// Self-contained C99 Lexer, Parser & Sandboxed Interpreter for Skill Nova Practice Lab

const MAX_EXECUTION_STEPS = 120000;

class CompileError extends Error {
  constructor(message, line = 1) {
    super(`Line ${line}: ${message}`);
    this.line = line;
  }
}

class RuntimeLimitError extends Error {}

class ReturnSignal {
  constructor(value) {
    this.value = value;
  }
}
class BreakSignal {}
class ContinueSignal {}

const TYPE_KEYWORDS = new Set([
  'int',
  'long',
  'short',
  'unsigned',
  'signed',
  'float',
  'double',
  'char',
  'void',
  'bool',
  '_Bool',
]);

const RESERVED_KEYWORDS = new Set([
  ...TYPE_KEYWORDS,
  'const',
  'struct',
  'if',
  'else',
  'for',
  'while',
  'do',
  'switch',
  'case',
  'default',
  'break',
  'continue',
  'return',
  'sizeof',
]);

function preprocessC(rawCode) {
  const defines = new Map([
    ['NULL', '0'],
    ['TRUE', '1'],
    ['FALSE', '0'],
    ['true', '1'],
    ['false', '0'],
  ]);

  // Strip block comments preserving newlines for accurate line numbers
  let code = String(rawCode).replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const lines = code.split(/\r?\n/);
  const outLines = [];

  for (let i = 0; i < lines.length; i++) {
    // Strip // comments outside string literals carefully
    let line = lines[i];
    let inStr = false;
    let inChr = false;
    let clean = '';
    for (let j = 0; j < line.length; j++) {
      const ch = line[j];
      const next = line[j + 1];
      if (!inChr && ch === '"' && line[j - 1] !== '\\') inStr = !inStr;
      else if (!inStr && ch === "'" && line[j - 1] !== '\\') inChr = !inChr;
      else if (!inStr && !inChr && ch === '/' && next === '/') break;
      clean += ch;
    }

    const trimmed = clean.trim();
    if (trimmed.startsWith('#')) {
      const defMatch = trimmed.match(/^#\s*define\s+([A-Za-z_]\w*)\s+(.+)$/);
      if (defMatch) {
        defines.set(defMatch[1], defMatch[2].trim());
      }
      outLines.push('');
    } else {
      outLines.push(clean);
    }
  }

  return { source: outLines.join('\n'), defines };
}

function decodeEscapeChar(ch) {
  switch (ch) {
    case 'n': return '\n';
    case 't': return '\t';
    case 'r': return '\r';
    case '0': return '\0';
    case '\\': return '\\';
    case '"': return '"';
    case "'": return "'";
    default: return ch;
  }
}

function tokenizeC(source, defines) {
  const tokens = [];
  let i = 0;
  let line = 1;
  const n = source.length;

  const twoCharOps = new Set([
    '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '<<', '>>', '->',
  ]);

  while (i < n) {
    const ch = source[i];
    if (ch === '\n') {
      line += 1;
      i += 1;
      continue;
    }
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    // String literal
    if (ch === '"') {
      i += 1;
      let val = '';
      while (i < n && source[i] !== '"') {
        if (source[i] === '\n') throw new CompileError('Unterminated string literal', line);
        if (source[i] === '\\' && i + 1 < n) {
          val += decodeEscapeChar(source[i + 1]);
          i += 2;
        } else {
          val += source[i++];
        }
      }
      if (i >= n) throw new CompileError('Unterminated string literal', line);
      i += 1;
      // Merge adjacent string literals like "hello " "world"
      if (tokens.length > 0 && tokens[tokens.length - 1].type === 'string') {
        tokens[tokens.length - 1].value += val;
      } else {
        tokens.push({ type: 'string', value: val, line });
      }
      continue;
    }

    // Char literal
    if (ch === "'") {
      i += 1;
      let val = '';
      if (source[i] === '\\' && i + 1 < n) {
        val = decodeEscapeChar(source[i + 1]);
        i += 2;
      } else {
        val = source[i++];
      }
      if (source[i] !== "'") throw new CompileError('Invalid character literal', line);
      i += 1;
      tokens.push({ type: 'char', value: val.charCodeAt(0) || 0, line });
      continue;
    }

    // Number literal
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(source[i + 1] || ''))) {
      const start = i;
      let isFloat = false;
      if (source[i] === '0' && (source[i + 1] === 'x' || source[i + 1] === 'X')) {
        i += 2;
        while (i < n && /[0-9a-fA-F]/.test(source[i])) i++;
        tokens.push({ type: 'number', value: parseInt(source.slice(start, i), 16), isFloat: false, line });
        continue;
      }
      while (i < n && /[0-9.]/.test(source[i])) {
        if (source[i] === '.') isFloat = true;
        i++;
      }
      if (i < n && (source[i] === 'e' || source[i] === 'E')) {
        isFloat = true;
        i++;
        if (source[i] === '+' || source[i] === '-') i++;
        while (i < n && /[0-9]/.test(source[i])) i++;
      }
      while (i < n && /[fFlLuU]/.test(source[i])) {
        if (source[i] === 'f' || source[i] === 'F') isFloat = true;
        i++;
      }
      const rawNum = source.slice(start, i).replace(/[fFlLuU]+$/g, '');
      tokens.push({ type: 'number', value: Number(rawNum), isFloat, line });
      continue;
    }

    // Identifier / Keyword / #define substitution
    if (/[A-Za-z_]/.test(ch)) {
      const start = i;
      while (i < n && /[A-Za-z0-9_]/.test(source[i])) i++;
      const ident = source.slice(start, i);
      if (defines.has(ident)) {
        const sub = defines.get(ident);
        if (/^-?\d+(\.\d+)?$/.test(sub)) {
          tokens.push({ type: 'number', value: Number(sub), isFloat: sub.includes('.'), line });
          continue;
        }
        if (sub.startsWith('"') && sub.endsWith('"')) {
          tokens.push({ type: 'string', value: sub.slice(1, -1), line });
          continue;
        }
      }
      if (RESERVED_KEYWORDS.has(ident)) {
        tokens.push({ type: 'keyword', value: ident, line });
      } else {
        tokens.push({ type: 'ident', value: ident, line });
      }
      continue;
    }

    // Two-char operator
    const pair = source.slice(i, i + 2);
    if (twoCharOps.has(pair)) {
      tokens.push({ type: 'op', value: pair, line });
      i += 2;
      continue;
    }

    // Single-char punctuation / operator
    if ('+-*/%<>=!&|^~?:;,.(){}[]'.includes(ch)) {
      const isPunct = ';,.(){}[]'.includes(ch);
      tokens.push({ type: isPunct ? 'punct' : 'op', value: ch, line });
      i += 1;
      continue;
    }

    throw new CompileError(`Unexpected character '${ch}'`, line);
  }

  tokens.push({ type: 'eof', value: '', line });
  return tokens;
}

class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  peek(offset = 0) {
    return this.tokens[this.pos + offset] || this.tokens[this.tokens.length - 1];
  }

  next() {
    const t = this.peek();
    if (t.type !== 'eof') this.pos += 1;
    return t;
  }

  match(value, type = null) {
    const t = this.peek();
    if (t.value === value && (!type || t.type === type)) {
      this.pos += 1;
      return true;
    }
    return false;
  }

  expect(value, msg = null) {
    const t = this.peek();
    if (t.value !== value) {
      throw new CompileError(msg || `Expected '${value}' before '${t.value || 'EOF'}'`, t.line);
    }
    this.pos += 1;
    return t;
  }

  isTypeStart(offset = 0) {
    const t = this.peek(offset);
    if (t.type === 'keyword' && (TYPE_KEYWORDS.has(t.value) || t.value === 'const' || t.value === 'struct')) {
      return true;
    }
    return false;
  }

  parseTypeSpecifier() {
    let isConst = false;
    while (this.peek().value === 'const') {
      isConst = true;
      this.next();
    }
    if (this.match('struct')) {
      const nameTok = this.peek();
      if (nameTok.type !== 'ident') throw new CompileError('Expected struct name', nameTok.line);
      this.next();
      let ptrDepth = 0;
      while (this.match('*')) ptrDepth += 1;
      return { base: `struct:${nameTok.value}`, isConst, ptrDepth };
    }
    const parts = [];
    while (this.peek().type === 'keyword' && TYPE_KEYWORDS.has(this.peek().value)) {
      parts.push(this.next().value);
    }
    if (parts.length === 0) {
      const t = this.peek();
      throw new CompileError(`Expected C data type before '${t.value}'`, t.line);
    }
    let ptrDepth = 0;
    while (this.match('*')) ptrDepth += 1;
    return { base: parts[parts.length - 1], rawParts: parts, isConst, ptrDepth };
  }

  parseProgram() {
    const structs = [];
    const globals = [];
    const functions = [];

    while (this.peek().type !== 'eof') {
      // Struct definition: struct Name { ... };
      if (this.peek().value === 'struct' && this.peek(2).value === '{') {
        structs.push(this.parseStructDef());
        continue;
      }

      const startPos = this.pos;
      const typeSpec = this.parseTypeSpecifier();
      let ptrDepth = typeSpec.ptrDepth;
      while (this.match('*')) ptrDepth += 1;

      const nameTok = this.peek();
      if (nameTok.type !== 'ident') {
        throw new CompileError(`Expected identifier, found '${nameTok.value}'`, nameTok.line);
      }
      this.next();

      if (this.peek().value === '(') {
        // Function declaration or definition
        functions.push(this.parseFunction({ ...typeSpec, ptrDepth }, nameTok.value, nameTok.line));
      } else {
        // Backtrack to parse full global variable declaration list (handles multi-vars/arrays)
        this.pos = startPos;
        globals.push(this.parseVarDeclStmt());
      }
    }

    return { type: 'Program', structs, globals, functions };
  }

  parseStructDef() {
    const line = this.peek().line;
    this.expect('struct');
    const name = this.next().value;
    this.expect('{');
    const fields = [];
    while (this.peek().value !== '}' && this.peek().type !== 'eof') {
      const fType = this.parseTypeSpecifier();
      while (true) {
        let ptr = fType.ptrDepth;
        while (this.match('*')) ptr += 1;
        const fname = this.next().value;
        const dims = [];
        while (this.match('[')) {
          const sizeExpr = this.peek().value === ']' ? null : this.parseExpr();
          this.expect(']');
          dims.push(sizeExpr);
        }
        fields.push({ name: fname, dataType: { ...fType, ptrDepth: ptr }, dims });
        if (!this.match(',')) break;
      }
      this.expect(';');
    }
    this.expect('}');
    this.expect(';');
    return { type: 'StructDef', name, fields, line };
  }

  parseFunction(returnType, name, line) {
    this.expect('(');
    const params = [];
    if (!this.match(')')) {
      if (this.peek().value === 'void' && this.peek(1).value === ')') {
        this.next();
        this.expect(')');
      } else {
        while (true) {
          const pType = this.parseTypeSpecifier();
          let ptr = pType.ptrDepth;
          while (this.match('*')) ptr += 1;
          let pname = null;
          let isArray = false;
          if (this.peek().type === 'ident') {
            pname = this.next().value;
          }
          while (this.match('[')) {
            if (this.peek().value !== ']') this.parseExpr();
            this.expect(']');
            isArray = true;
          }
          if (isArray) ptr += 1;
          params.push({ name: pname, dataType: { ...pType, ptrDepth: ptr }, isArray });
          if (!this.match(',')) break;
        }
        this.expect(')');
      }
    }

    if (this.match(';')) {
      // Forward prototype
      return { type: 'FuncProto', returnType, name, params, line };
    }
    const body = this.parseBlock();
    return { type: 'FuncDef', returnType, name, params, body, line };
  }

  parseBlock() {
    const line = this.peek().line;
    this.expect('{');
    const stmts = [];
    while (this.peek().value !== '}' && this.peek().type !== 'eof') {
      stmts.push(this.parseStatement());
    }
    this.expect('}');
    return { type: 'Block', stmts, line };
  }

  parseStatement() {
    const t = this.peek();
    if (t.value === '{') return this.parseBlock();
    if (t.value === ';') {
      this.next();
      return { type: 'Empty', line: t.line };
    }
    if (this.isTypeStart()) {
      return this.parseVarDeclStmt();
    }
    if (t.value === 'if') return this.parseIf();
    if (t.value === 'for') return this.parseFor();
    if (t.value === 'while') return this.parseWhile();
    if (t.value === 'do') return this.parseDoWhile();
    if (t.value === 'switch') return this.parseSwitch();
    if (t.value === 'return') {
      this.next();
      const expr = this.peek().value === ';' ? null : this.parseExpr();
      this.expect(';');
      return { type: 'Return', expr, line: t.line };
    }
    if (t.value === 'break') {
      this.next();
      this.expect(';');
      return { type: 'Break', line: t.line };
    }
    if (t.value === 'continue') {
      this.next();
      this.expect(';');
      return { type: 'Continue', line: t.line };
    }

    const expr = this.parseExpr();
    this.expect(';');
    return { type: 'ExprStmt', expr, line: t.line };
  }

  parseVarDeclStmt(consumeSemi = true) {
    const line = this.peek().line;
    const baseType = this.parseTypeSpecifier();
    const decls = [];

    while (true) {
      let ptrDepth = decls.length === 0 ? baseType.ptrDepth : 0;
      while (this.match('*')) ptrDepth += 1;
      const nameTok = this.peek();
      if (nameTok.type !== 'ident') {
        throw new CompileError(`Expected variable name, got '${nameTok.value}'`, nameTok.line);
      }
      this.next();

      const dims = [];
      while (this.match('[')) {
        const sizeExpr = this.peek().value === ']' ? null : this.parseExpr();
        this.expect(']');
        dims.push(sizeExpr);
      }

      let init = null;
      if (this.match('=')) {
        init = this.parseInitializer();
      }
      decls.push({ name: nameTok.value, dataType: { ...baseType, ptrDepth }, dims, init });
      if (!this.match(',')) break;
    }

    if (consumeSemi) this.expect(';');
    return { type: 'VarDecl', decls, line };
  }

  parseInitializer() {
    if (this.match('{')) {
      const items = [];
      if (!this.match('}')) {
        while (true) {
          if (this.peek().value === '}') break;
          items.push(this.parseInitializer());
          if (!this.match(',')) break;
        }
        this.expect('}');
      }
      return { type: 'InitList', items };
    }
    return this.parseAssign();
  }

  parseIf() {
    const line = this.next().line;
    this.expect('(');
    const cond = this.parseExpr();
    this.expect(')');
    const thenBranch = this.parseStatement();
    let elseBranch = null;
    if (this.match('else')) {
      elseBranch = this.parseStatement();
    }
    return { type: 'If', cond, thenBranch, elseBranch, line };
  }

  parseFor() {
    const line = this.next().line;
    this.expect('(');
    let init = null;
    if (this.peek().value !== ';') {
      if (this.isTypeStart()) {
        init = this.parseVarDeclStmt(false);
      } else {
        init = { type: 'ExprStmt', expr: this.parseExpr(), line };
      }
    }
    this.expect(';');
    const cond = this.peek().value === ';' ? null : this.parseExpr();
    this.expect(';');
    const update = this.peek().value === ')' ? null : this.parseExpr();
    this.expect(')');
    const body = this.parseStatement();
    return { type: 'For', init, cond, update, body, line };
  }

  parseWhile() {
    const line = this.next().line;
    this.expect('(');
    const cond = this.parseExpr();
    this.expect(')');
    const body = this.parseStatement();
    return { type: 'While', cond, body, line };
  }

  parseDoWhile() {
    const line = this.next().line;
    const body = this.parseStatement();
    this.expect('while');
    this.expect('(');
    const cond = this.parseExpr();
    this.expect(')');
    this.expect(';');
    return { type: 'DoWhile', body, cond, line };
  }

  parseSwitch() {
    const line = this.next().line;
    this.expect('(');
    const expr = this.parseExpr();
    this.expect(')');
    this.expect('{');
    const cases = [];
    while (this.peek().value !== '}' && this.peek().type !== 'eof') {
      if (this.match('case')) {
        const valExpr = this.parseExpr();
        this.expect(':');
        const stmts = [];
        while (!['case', 'default', '}'].includes(this.peek().value) && this.peek().type !== 'eof') {
          stmts.push(this.parseStatement());
        }
        cases.push({ isDefault: false, valExpr, stmts });
      } else if (this.match('default')) {
        this.expect(':');
        const stmts = [];
        while (!['case', 'default', '}'].includes(this.peek().value) && this.peek().type !== 'eof') {
          stmts.push(this.parseStatement());
        }
        cases.push({ isDefault: true, valExpr: null, stmts });
      } else {
        throw new CompileError(`Unexpected token '${this.peek().value}' in switch`, this.peek().line);
      }
    }
    this.expect('}');
    return { type: 'Switch', expr, cases, line };
  }

  parseExpr() {
    let left = this.parseAssign();
    while (this.match(',')) {
      const right = this.parseAssign();
      left = { type: 'Comma', left, right, line: left.line };
    }
    return left;
  }

  parseAssign() {
    const left = this.parseTernary();
    const ops = ['=', '+=', '-=', '*=', '/=', '%='];
    if (ops.includes(this.peek().value)) {
      const op = this.next().value;
      const right = this.parseAssign();
      return { type: 'Assign', op, left, right, line: left.line };
    }
    return left;
  }

  parseTernary() {
    const cond = this.parseLogicalOr();
    if (this.match('?')) {
      const tExpr = this.parseExpr();
      this.expect(':');
      const fExpr = this.parseTernary();
      return { type: 'Ternary', cond, tExpr, fExpr, line: cond.line };
    }
    return cond;
  }

  parseLogicalOr() {
    let left = this.parseLogicalAnd();
    while (this.match('||')) {
      left = { type: 'Binary', op: '||', left, right: this.parseLogicalAnd(), line: left.line };
    }
    return left;
  }

  parseLogicalAnd() {
    let left = this.parseBitOr();
    while (this.match('&&')) {
      left = { type: 'Binary', op: '&&', left, right: this.parseBitOr(), line: left.line };
    }
    return left;
  }

  parseBitOr() {
    let left = this.parseBitXor();
    while (this.match('|')) {
      left = { type: 'Binary', op: '|', left, right: this.parseBitXor(), line: left.line };
    }
    return left;
  }

  parseBitXor() {
    let left = this.parseBitAnd();
    while (this.match('^')) {
      left = { type: 'Binary', op: '^', left, right: this.parseBitAnd(), line: left.line };
    }
    return left;
  }

  parseBitAnd() {
    let left = this.parseEquality();
    while (this.match('&')) {
      left = { type: 'Binary', op: '&', left, right: this.parseEquality(), line: left.line };
    }
    return left;
  }

  parseEquality() {
    let left = this.parseRelational();
    while (this.peek().value === '==' || this.peek().value === '!=') {
      const op = this.next().value;
      left = { type: 'Binary', op, left, right: this.parseRelational(), line: left.line };
    }
    return left;
  }

  parseRelational() {
    let left = this.parseShift();
    while (['<', '>', '<=', '>='].includes(this.peek().value)) {
      const op = this.next().value;
      left = { type: 'Binary', op, left, right: this.parseShift(), line: left.line };
    }
    return left;
  }

  parseShift() {
    let left = this.parseAdd();
    while (this.peek().value === '<<' || this.peek().value === '>>') {
      const op = this.next().value;
      left = { type: 'Binary', op, left, right: this.parseAdd(), line: left.line };
    }
    return left;
  }

  parseAdd() {
    let left = this.parseMul();
    while (this.peek().value === '+' || this.peek().value === '-') {
      const op = this.next().value;
      left = { type: 'Binary', op, left, right: this.parseMul(), line: left.line };
    }
    return left;
  }

  parseMul() {
    let left = this.parseUnary();
    while (['*', '/', '%'].includes(this.peek().value)) {
      const op = this.next().value;
      left = { type: 'Binary', op, left, right: this.parseUnary(), line: left.line };
    }
    return left;
  }

  parseUnary() {
    const t = this.peek();
    // Cast syntax: (int)x or (double)x
    if (t.value === '(' && this.isTypeStart(1)) {
      this.next();
      const castType = this.parseTypeSpecifier();
      this.expect(')');
      return { type: 'Cast', dataType: castType, expr: this.parseUnary(), line: t.line };
    }
    if (t.value === 'sizeof') {
      this.next();
      this.expect('(');
      if (this.isTypeStart()) {
        const dt = this.parseTypeSpecifier();
        this.expect(')');
        return { type: 'SizeofType', dataType: dt, line: t.line };
      }
      const expr = this.parseExpr();
      this.expect(')');
      return { type: 'SizeofExpr', expr, line: t.line };
    }
    if (['+', '-', '!', '~', '*', '&', '++', '--'].includes(t.value)) {
      const op = this.next().value;
      return { type: 'Unary', op, expr: this.parseUnary(), line: t.line };
    }
    return this.parsePostfix();
  }

  parsePostfix() {
    let expr = this.parsePrimary();
    while (true) {
      if (this.match('(')) {
        const args = [];
        if (!this.match(')')) {
          while (true) {
            args.push(this.parseAssign());
            if (!this.match(',')) break;
          }
          this.expect(')');
        }
        expr = { type: 'Call', callee: expr, args, line: expr.line };
      } else if (this.match('[')) {
        const index = this.parseExpr();
        this.expect(']');
        expr = { type: 'Index', target: expr, index, line: expr.line };
      } else if (this.match('.')) {
        const field = this.next().value;
        expr = { type: 'Member', target: expr, field, viaPtr: false, line: expr.line };
      } else if (this.match('->')) {
        const field = this.next().value;
        expr = { type: 'Member', target: expr, field, viaPtr: true, line: expr.line };
      } else if (this.peek().value === '++' || this.peek().value === '--') {
        const op = this.next().value;
        expr = { type: 'PostUpdate', op, target: expr, line: expr.line };
      } else {
        break;
      }
    }
    return expr;
  }

  parsePrimary() {
    const t = this.next();
    if (t.type === 'number') {
      return { type: 'Literal', value: t.value, dataKind: t.isFloat ? 'double' : 'int', line: t.line };
    }
    if (t.type === 'char') {
      return { type: 'Literal', value: t.value, dataKind: 'char', line: t.line };
    }
    if (t.type === 'string') {
      return { type: 'StringLit', value: t.value, line: t.line };
    }
    if (t.type === 'ident') {
      return { type: 'Ident', name: t.value, line: t.line };
    }
    if (t.value === '(') {
      const inner = this.parseExpr();
      this.expect(')');
      return inner;
    }
    throw new CompileError(`Unexpected token '${t.value}'`, t.line);
  }
}

// ---------- Runtime & Built-ins ----------

function makeCell(value, baseType = 'int', isFloat = false) {
  return { value, baseType, isFloat };
}

function isFloatBase(base) {
  return base === 'float' || base === 'double';
}

function castNumber(val, baseType) {
  if (val && typeof val === 'object' && val.__ptr) return val;
  if (baseType === 'char') {
    const n = Math.trunc(Number(val) || 0);
    return ((n + 128) % 256 + 256) % 256 - 128;
  }
  if (baseType === 'bool' || baseType === '_Bool') return val ? 1 : 0;
  if (isFloatBase(baseType)) return Number(val) || 0;
  return Math.trunc(Number(val) || 0);
}

function ptrToString(val) {
  if (val && typeof val === 'object' && val.__ptr) {
    let out = '';
    for (let i = val.index; i < val.base.length; i++) {
      const code = val.base[i]?.value ?? 0;
      if (code === 0) break;
      out += String.fromCharCode(code);
    }
    return out;
  }
  if (typeof val === 'string') return val;
  return '';
}

function stringToCharArray(str, fixedLen = null) {
  const chars = [...str].map((c) => makeCell(c.charCodeAt(0), 'char'));
  chars.push(makeCell(0, 'char'));
  const targetLen = fixedLen && fixedLen > chars.length ? fixedLen : chars.length;
  while (chars.length < targetLen) chars.push(makeCell(0, 'char'));
  return { __arr: true, elemType: 'char', items: chars };
}

function valueToPointer(val) {
  if (val && typeof val === 'object') {
    if (val.__ptr) return val;
    if (val.__arr) return { __ptr: true, base: val.items, index: 0 };
  }
  if (typeof val === 'string') {
    const arr = stringToCharArray(val);
    return { __ptr: true, base: arr.items, index: 0 };
  }
  return val;
}

function formatPrintf(fmt, args) {
  let argIdx = 0;
  let out = '';
  for (let i = 0; i < fmt.length; i++) {
    if (fmt[i] !== '%') {
      out += fmt[i];
      continue;
    }
    if (fmt[i + 1] === '%') {
      out += '%';
      i += 1;
      continue;
    }
    const rest = fmt.slice(i + 1);
    const m = rest.match(/^([-+ 0#]*)(\d*)(?:\.(\d+))?(hh|h|ll|l)?([diuoxXfFeEgGcs])/);
    if (!m) {
      out += '%';
      continue;
    }
    const flags = m[1] || '';
    const width = m[2] ? parseInt(m[2], 10) : 0;
    const prec = m[3] !== undefined ? parseInt(m[3], 10) : null;
    const spec = m[5];
    i += m[0].length;

    const raw = args[argIdx++];
    let piece = '';

    if (spec === 's') {
      piece = ptrToString(raw);
      if (prec !== null) piece = piece.slice(0, prec);
    } else if (spec === 'c') {
      const code = Number(raw) || 0;
      piece = code === 0 ? '' : String.fromCharCode(code);
    } else if (spec === 'd' || spec === 'i') {
      piece = String(Math.trunc(Number(raw) || 0));
    } else if (spec === 'u') {
      piece = String((Math.trunc(Number(raw) || 0)) >>> 0);
    } else if (spec === 'x' || spec === 'X') {
      piece = ((Math.trunc(Number(raw) || 0)) >>> 0).toString(16);
      if (spec === 'X') piece = piece.toUpperCase();
    } else if (spec === 'o') {
      piece = ((Math.trunc(Number(raw) || 0)) >>> 0).toString(8);
    } else {
      const num = Number(raw) || 0;
      const digits = prec !== null ? prec : 6;
      piece = num.toFixed(digits);
    }

    if (width > piece.length) {
      const padChar = flags.includes('0') && !flags.includes('-') ? '0' : ' ';
      if (flags.includes('-')) piece = piece.padEnd(width, ' ');
      else piece = piece.padStart(width, padChar);
    }
    out += piece;
  }
  return out;
}

class Env {
  constructor(parent = null) {
    this.parent = parent;
    this.vars = new Map();
  }
  define(name, cell) {
    this.vars.set(name, cell);
  }
  getCell(name, line = 1) {
    if (this.vars.has(name)) return this.vars.get(name);
    if (this.parent) return this.parent.getCell(name, line);
    throw new CompileError(`Undeclared identifier '${name}'`, line);
  }
}

class CInterpreter {
  constructor(program, stdinText = '') {
    this.structs = new Map(program.structs.map((s) => [s.name, s]));
    this.functions = new Map();
    for (const f of program.functions) {
      if (f.type === 'FuncDef' || !this.functions.has(f.name)) {
        this.functions.set(f.name, f);
      }
    }
    this.globalEnv = new Env();
    this.globals = program.globals;
    this.stdout = [];
    this.steps = 0;
    this.stdinTokens = String(stdinText || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    this.stdinPos = 0;
    this.stdinChars = [...String(stdinText || '')];
    this.stdinCharPos = 0;
  }

  tick() {
    this.steps += 1;
    if (this.steps > MAX_EXECUTION_STEPS) {
      throw new RuntimeLimitError(
        `Execution exceeded ${MAX_EXECUTION_STEPS.toLocaleString()} steps (check for infinite loops).`
      );
    }
  }

  sizeofType(dt) {
    if (dt.ptrDepth > 0) return 8;
    if (dt.base === 'char' || dt.base === 'bool' || dt.base === '_Bool') return 1;
    if (dt.base === 'short') return 2;
    if (dt.base === 'long' || dt.base === 'double') return 8;
    return 4;
  }

  initVarDecl(decl, env) {
    const dt = decl.dataType;
    if (decl.dims.length > 0) {
      const dimSizes = decl.dims.map((d) => (d ? Math.max(0, Math.trunc(Number(this.evalExpr(d, env)))) : null));
      if (dimSizes.length === 1 && dt.base === 'char' && decl.init?.type === 'StringLit') {
        const arr = stringToCharArray(decl.init.value, dimSizes[0]);
        env.define(decl.name, { value: arr, baseType: 'char', isArray: true });
        return;
      }
      const makeDim = (depth, initNode) => {
        const itemsInit = initNode?.type === 'InitList' ? initNode.items : [];
        const len = dimSizes[depth] !== null ? dimSizes[depth] : itemsInit.length;
        const cells = [];
        for (let i = 0; i < len; i++) {
          if (depth + 1 < dimSizes.length) {
            cells.push({ value: makeDim(depth + 1, itemsInit[i]), baseType: dt.base, isArray: true });
          } else {
            const rawV = itemsInit[i] ? this.evalExpr(itemsInit[i], env) : 0;
            cells.push(makeCell(castNumber(rawV, dt.base), dt.base, isFloatBase(dt.base)));
          }
        }
        return { __arr: true, elemType: dt.base, items: cells };
      };
      env.define(decl.name, { value: makeDim(0, decl.init), baseType: dt.base, isArray: true });
      return;
    }

    if (dt.base.startsWith('struct:') && dt.ptrDepth === 0) {
      const sName = dt.base.slice(7);
      const sDef = this.structs.get(sName);
      if (!sDef) throw new CompileError(`Unknown struct '${sName}'`);
      const fields = new Map();
      const initItems = decl.init?.type === 'InitList' ? decl.init.items : [];
      sDef.fields.forEach((f, idx) => {
        const v = initItems[idx] ? this.evalExpr(initItems[idx], env) : 0;
        fields.set(f.name, makeCell(castNumber(v, f.dataType.base), f.dataType.base));
      });
      env.define(decl.name, { value: { __struct: true, name: sName, fields }, baseType: dt.base });
      return;
    }

    let val = 0;
    if (decl.init) {
      const raw = this.evalExpr(decl.init, env);
      val = dt.ptrDepth > 0 ? valueToPointer(raw) : castNumber(raw, dt.base);
    }
    env.define(decl.name, makeCell(val, dt.base, isFloatBase(dt.base)));
  }

  getLValueCell(expr, env) {
    if (expr.type === 'Ident') {
      return env.getCell(expr.name, expr.line);
    }
    if (expr.type === 'Unary' && expr.op === '*') {
      const ptr = this.evalExpr(expr.expr, env);
      if (!ptr || !ptr.__ptr || ptr.index < 0 || ptr.index >= ptr.base.length) {
        throw new Error('Null or out-of-bounds pointer dereference');
      }
      return ptr.base[ptr.index];
    }
    if (expr.type === 'Index') {
      const targetVal = this.evalExpr(expr.target, env);
      const idx = Math.trunc(Number(this.evalExpr(expr.index, env)) || 0);
      const ptr = valueToPointer(targetVal);
      if (!ptr || !ptr.__ptr || ptr.index + idx < 0 || ptr.index + idx >= ptr.base.length) {
        throw new Error(`Array index [${idx}] out of bounds`);
      }
      return ptr.base[ptr.index + idx];
    }
    if (expr.type === 'Member') {
      const baseVal = this.evalExpr(expr.target, env);
      const structObj = expr.viaPtr ? baseVal?.base?.[baseVal.index]?.value : baseVal;
      if (!structObj || !structObj.__struct) throw new Error('Invalid struct member access');
      if (!structObj.fields.has(expr.field)) throw new CompileError(`Struct has no field '${expr.field}'`, expr.line);
      return structObj.fields.get(expr.field);
    }
    throw new CompileError('Expression is not assignable', expr.line);
  }

  evalBuiltin(name, args, env) {
    switch (name) {
      case 'printf': {
        const fmt = ptrToString(args[0]);
        this.stdout.push(formatPrintf(fmt, args.slice(1)));
        return fmt.length;
      }
      case 'puts': {
        const s = ptrToString(args[0]);
        this.stdout.push(`${s}\n`);
        return 1;
      }
      case 'putchar': {
        this.stdout.push(String.fromCharCode(Number(args[0]) || 0));
        return Number(args[0]) || 0;
      }
      case 'getchar': {
        if (this.stdinCharPos >= this.stdinChars.length) return -1;
        return this.stdinChars[this.stdinCharPos++].charCodeAt(0);
      }
      case 'scanf': {
        const fmt = ptrToString(args[0]);
        const specs = [...fmt.matchAll(/%([diufcs]|lf|ld)/g)].map((m) => m[1]);
        let count = 0;
        for (let i = 0; i < specs.length; i++) {
          const ptr = args[i + 1];
          if (!ptr || !ptr.__ptr) break;
          if (this.stdinPos >= this.stdinTokens.length) break;
          const tok = this.stdinTokens[this.stdinPos++];
          const sp = specs[i];
          if (sp === 's') {
            for (let k = 0; k < tok.length && ptr.index + k + 1 < ptr.base.length; k++) {
              ptr.base[ptr.index + k].value = tok.charCodeAt(k);
            }
            const endIdx = Math.min(ptr.base.length - 1, ptr.index + tok.length);
            ptr.base[endIdx].value = 0;
          } else if (sp === 'c') {
            ptr.base[ptr.index].value = tok.charCodeAt(0) || 0;
          } else if (sp === 'f' || sp === 'lf') {
            const num = parseFloat(tok);
            if (Number.isNaN(num)) break;
            ptr.base[ptr.index].value = num;
          } else {
            const num = parseInt(tok, 10);
            if (Number.isNaN(num)) break;
            ptr.base[ptr.index].value = num;
          }
          count += 1;
        }
        return count;
      }
      case 'sprintf': {
        const dst = valueToPointer(args[0]);
        const str = formatPrintf(ptrToString(args[1]), args.slice(2));
        if (dst?.__ptr) {
          for (let k = 0; k < str.length && dst.index + k + 1 < dst.base.length; k++) {
            dst.base[dst.index + k].value = str.charCodeAt(k);
          }
          dst.base[Math.min(dst.base.length - 1, dst.index + str.length)].value = 0;
        }
        return str.length;
      }
      case 'strlen': return ptrToString(args[0]).length;
      case 'strcmp': {
        const a = ptrToString(args[0]);
        const b = ptrToString(args[1]);
        return a === b ? 0 : a < b ? -1 : 1;
      }
      case 'strcpy': {
        const dst = valueToPointer(args[0]);
        const src = ptrToString(args[1]);
        if (dst?.__ptr) {
          for (let k = 0; k < src.length && dst.index + k + 1 < dst.base.length; k++) {
            dst.base[dst.index + k].value = src.charCodeAt(k);
          }
          dst.base[Math.min(dst.base.length - 1, dst.index + src.length)].value = 0;
        }
        return dst;
      }
      case 'strcat': {
        const dst = valueToPointer(args[0]);
        const combined = ptrToString(dst) + ptrToString(args[1]);
        if (dst?.__ptr) {
          for (let k = 0; k < combined.length && dst.index + k + 1 < dst.base.length; k++) {
            dst.base[dst.index + k].value = combined.charCodeAt(k);
          }
          dst.base[Math.min(dst.base.length - 1, dst.index + combined.length)].value = 0;
        }
        return dst;
      }
      case 'sqrt': return Math.sqrt(Number(args[0]) || 0);
      case 'pow': return Math.pow(Number(args[0]) || 0, Number(args[1]) || 0);
      case 'abs': return Math.trunc(Math.abs(Number(args[0]) || 0));
      case 'fabs': return Math.abs(Number(args[0]) || 0);
      case 'ceil': return Math.ceil(Number(args[0]) || 0);
      case 'floor': return Math.floor(Number(args[0]) || 0);
      case 'round': return Math.round(Number(args[0]) || 0);
      case 'fmax': return Math.max(Number(args[0]) || 0, Number(args[1]) || 0);
      case 'fmin': return Math.min(Number(args[0]) || 0, Number(args[1]) || 0);
      case 'atoi': return parseInt(ptrToString(args[0]), 10) || 0;
      case 'atof': return parseFloat(ptrToString(args[0])) || 0;
      case 'toupper': {
        const ch = String.fromCharCode(Number(args[0]) || 0).toUpperCase();
        return ch.charCodeAt(0);
      }
      case 'tolower': {
        const ch = String.fromCharCode(Number(args[0]) || 0).toLowerCase();
        return ch.charCodeAt(0);
      }
      case 'isdigit': return /[0-9]/.test(String.fromCharCode(Number(args[0]) || 0)) ? 1 : 0;
      case 'isalpha': return /[a-zA-Z]/.test(String.fromCharCode(Number(args[0]) || 0)) ? 1 : 0;
      case 'isalnum': return /[a-zA-Z0-9]/.test(String.fromCharCode(Number(args[0]) || 0)) ? 1 : 0;
      case 'isspace': return /\s/.test(String.fromCharCode(Number(args[0]) || 0)) ? 1 : 0;
      case 'rand': return Math.floor(Math.random() * 32768);
      case 'srand': return 0;
      default: return undefined;
    }
  }

  callFunction(name, args, line = 1) {
    const fn = this.functions.get(name);
    if (!fn || fn.type !== 'FuncDef') {
      throw new CompileError(`Undefined reference to function '${name}'`, line);
    }
    const fnEnv = new Env(this.globalEnv);
    fn.params.forEach((p, idx) => {
      if (!p.name) return;
      const argVal = args[idx] ?? 0;
      if (p.dataType.ptrDepth > 0) {
        fnEnv.define(p.name, makeCell(valueToPointer(argVal), p.dataType.base));
      } else {
        fnEnv.define(p.name, makeCell(castNumber(argVal, p.dataType.base), p.dataType.base, isFloatBase(p.dataType.base)));
      }
    });

    const sig = this.execBlock(fn.body, fnEnv);
    if (sig instanceof ReturnSignal) {
      return sig.value;
    }
    return 0;
  }

  evalExpr(expr, env) {
    this.tick();
    switch (expr.type) {
      case 'Literal': return expr.value;
      case 'StringLit': return valueToPointer(expr.value);
      case 'Ident': {
        const cell = env.getCell(expr.name, expr.line);
        if (cell.isArray) return valueToPointer(cell.value);
        return cell.value;
      }
      case 'Comma':
        this.evalExpr(expr.left, env);
        return this.evalExpr(expr.right, env);
      case 'Cast': {
        const v = this.evalExpr(expr.expr, env);
        return expr.dataType.ptrDepth > 0 ? valueToPointer(v) : castNumber(v, expr.dataType.base);
      }
      case 'SizeofType': return this.sizeofType(expr.dataType);
      case 'SizeofExpr': {
        const v = this.evalExpr(expr.expr, env);
        if (v && v.__ptr) return v.base.length * 4;
        return 4;
      }
      case 'Unary': {
        if (expr.op === '&') {
          const cell = this.getLValueCell(expr.expr, env);
          return { __ptr: true, base: [cell], index: 0 };
        }
        if (expr.op === '*') {
          const ptr = this.evalExpr(expr.expr, env);
          if (!ptr || !ptr.__ptr || ptr.index < 0 || ptr.index >= ptr.base.length) {
            throw new Error('Null or out-of-bounds pointer dereference');
          }
          return ptr.base[ptr.index].value;
        }
        if (expr.op === '++' || expr.op === '--') {
          const cell = this.getLValueCell(expr.expr, env);
          if (cell.value?.__ptr) {
            cell.value = { ...cell.value, index: cell.value.index + (expr.op === '++' ? 1 : -1) };
            return cell.value;
          }
          cell.value = (Number(cell.value) || 0) + (expr.op === '++' ? 1 : -1);
          return cell.value;
        }
        const v = this.evalExpr(expr.expr, env);
        if (expr.op === '+') return +v;
        if (expr.op === '-') return -v;
        if (expr.op === '!') return v ? 0 : 1;
        if (expr.op === '~') return ~(Math.trunc(Number(v) || 0));
        return v;
      }
      case 'PostUpdate': {
        const cell = this.getLValueCell(expr.target, env);
        const oldVal = cell.value;
        if (oldVal?.__ptr) {
          cell.value = { ...oldVal, index: oldVal.index + (expr.op === '++' ? 1 : -1) };
          return oldVal;
        }
        cell.value = (Number(oldVal) || 0) + (expr.op === '++' ? 1 : -1);
        return oldVal;
      }
      case 'Index': {
        const targetVal = this.evalExpr(expr.target, env);
        const idx = Math.trunc(Number(this.evalExpr(expr.index, env)) || 0);
        const ptr = valueToPointer(targetVal);
        if (!ptr || !ptr.__ptr || ptr.index + idx < 0 || ptr.index + idx >= ptr.base.length) {
          throw new Error(`Array index [${idx}] out of bounds`);
        }
        const item = ptr.base[ptr.index + idx];
        if (item.isArray) return valueToPointer(item.value);
        return item.value;
      }
      case 'Member': {
        const cell = this.getLValueCell(expr, env);
        return cell.value;
      }
      case 'Assign': {
        const cell = this.getLValueCell(expr.left, env);
        const rhs = this.evalExpr(expr.right, env);
        if (expr.op === '=') {
          cell.value = rhs?.__ptr || rhs?.__struct ? rhs : castNumber(rhs, cell.baseType);
        } else {
          const cur = Number(cell.value) || 0;
          const r = Number(rhs) || 0;
          let next = cur;
          if (expr.op === '+=') next = cur + r;
          else if (expr.op === '-=') next = cur - r;
          else if (expr.op === '*=') next = cur * r;
          else if (expr.op === '/=') {
            if (r === 0) throw new Error('Division by zero');
            next = isFloatBase(cell.baseType) ? cur / r : Math.trunc(cur / r);
          } else if (expr.op === '%=') {
            if (r === 0) throw new Error('Modulo by zero');
            next = Math.trunc(cur) % Math.trunc(r);
          }
          cell.value = castNumber(next, cell.baseType);
        }
        return cell.value;
      }
      case 'Ternary':
        return this.evalExpr(expr.cond, env)
          ? this.evalExpr(expr.tExpr, env)
          : this.evalExpr(expr.fExpr, env);
      case 'Binary': {
        if (expr.op === '&&') return this.evalExpr(expr.left, env) ? (this.evalExpr(expr.right, env) ? 1 : 0) : 0;
        if (expr.op === '||') return this.evalExpr(expr.left, env) ? 1 : (this.evalExpr(expr.right, env) ? 1 : 0);
        const l = this.evalExpr(expr.left, env);
        const r = this.evalExpr(expr.right, env);
        // Pointer arithmetic ptr + int / ptr - int
        if (l?.__ptr && typeof r === 'number') {
          return { ...l, index: l.index + (expr.op === '+' ? Math.trunc(r) : -Math.trunc(r)) };
        }
        switch (expr.op) {
          case '+': return l + r;
          case '-': return l - r;
          case '*': return l * r;
          case '/': {
            if (r === 0) throw new Error('Division by zero');
            return Number.isInteger(l) && Number.isInteger(r) ? Math.trunc(l / r) : l / r;
          }
          case '%': {
            if (r === 0) throw new Error('Modulo by zero');
            return Math.trunc(l) % Math.trunc(r);
          }
          case '==': return l == r ? 1 : 0;
          case '!=': return l != r ? 1 : 0;
          case '<': return l < r ? 1 : 0;
          case '>': return l > r ? 1 : 0;
          case '<=': return l <= r ? 1 : 0;
          case '>=': return l >= r ? 1 : 0;
          case '&': return Math.trunc(l) & Math.trunc(r);
          case '|': return Math.trunc(l) | Math.trunc(r);
          case '^': return Math.trunc(l) ^ Math.trunc(r);
          case '<<': return Math.trunc(l) << Math.trunc(r);
          case '>>': return Math.trunc(l) >> Math.trunc(r);
          default: return 0;
        }
      }
      case 'Call': {
        if (expr.callee.type !== 'Ident') throw new CompileError('Unsupported function call target', expr.line);
        const fnName = expr.callee.name;
        const args = expr.args.map((a) => this.evalExpr(a, env));
        const builtinRes = this.evalBuiltin(fnName, args, env);
        if (builtinRes !== undefined) return builtinRes;
        return this.callFunction(fnName, args, expr.line);
      }
      default:
        return 0;
    }
  }

  execBlock(block, parentEnv) {
    const scope = new Env(parentEnv);
    for (const stmt of block.stmts) {
      const sig = this.execStmt(stmt, scope);
      if (sig) return sig;
    }
    return null;
  }

  execStmt(stmt, env) {
    this.tick();
    switch (stmt.type) {
      case 'Empty': return null;
      case 'Block': return this.execBlock(stmt, env);
      case 'VarDecl':
        for (const decl of stmt.decls) this.initVarDecl(decl, env);
        return null;
      case 'ExprStmt':
        this.evalExpr(stmt.expr, env);
        return null;
      case 'Return':
        return new ReturnSignal(stmt.expr ? this.evalExpr(stmt.expr, env) : 0);
      case 'Break': return new BreakSignal();
      case 'Continue': return new ContinueSignal();
      case 'If':
        if (this.evalExpr(stmt.cond, env)) return this.execStmt(stmt.thenBranch, env);
        if (stmt.elseBranch) return this.execStmt(stmt.elseBranch, env);
        return null;
      case 'While':
        while (this.evalExpr(stmt.cond, env)) {
          this.tick();
          const sig = this.execStmt(stmt.body, env);
          if (sig instanceof BreakSignal) break;
          if (sig instanceof ReturnSignal) return sig;
        }
        return null;
      case 'DoWhile':
        do {
          this.tick();
          const sig = this.execStmt(stmt.body, env);
          if (sig instanceof BreakSignal) break;
          if (sig instanceof ReturnSignal) return sig;
        } while (this.evalExpr(stmt.cond, env));
        return null;
      case 'For': {
        const loopEnv = new Env(env);
        if (stmt.init) this.execStmt(stmt.init, loopEnv);
        while (!stmt.cond || this.evalExpr(stmt.cond, loopEnv)) {
          this.tick();
          const sig = this.execStmt(stmt.body, loopEnv);
          if (sig instanceof BreakSignal) break;
          if (sig instanceof ReturnSignal) return sig;
          if (stmt.update) this.evalExpr(stmt.update, loopEnv);
        }
        return null;
      }
      case 'Switch': {
        const target = this.evalExpr(stmt.expr, env);
        let matched = false;
        const switchEnv = new Env(env);
        const defaultIdx = stmt.cases.findIndex((c) => c.isDefault);
        for (let i = 0; i < stmt.cases.length; i++) {
          const c = stmt.cases[i];
          if (!matched && !c.isDefault && this.evalExpr(c.valExpr, env) == target) {
            matched = true;
          }
          if (matched) {
            for (const s of c.stmts) {
              const sig = this.execStmt(s, switchEnv);
              if (sig instanceof BreakSignal) return null;
              if (sig instanceof ReturnSignal || sig instanceof ContinueSignal) return sig;
            }
          }
        }
        if (!matched && defaultIdx >= 0) {
          for (let i = defaultIdx; i < stmt.cases.length; i++) {
            for (const s of stmt.cases[i].stmts) {
              const sig = this.execStmt(s, switchEnv);
              if (sig instanceof BreakSignal) return null;
              if (sig instanceof ReturnSignal || sig instanceof ContinueSignal) return sig;
            }
          }
        }
        return null;
      }
      default:
        return null;
    }
  }

  run() {
    for (const g of this.globals) {
      this.execStmt(g, this.globalEnv);
    }
    if (!this.functions.has('main') || this.functions.get('main').type !== 'FuncDef') {
      throw new CompileError('No `main()` function defined.');
    }
    const exitCode = this.callFunction('main', [], this.functions.get('main').line);
    return {
      stdout: this.stdout.join(''),
      exitCode: Number(exitCode) || 0,
    };
  }
}

export function executeCSandbox(rawCode = '', stdin = '') {
  const started = Date.now();
  try {
    const { source, defines } = preprocessC(rawCode);
    const tokens = tokenizeC(source, defines);
    const parser = new Parser(tokens);
    const ast = parser.parseProgram();
    const interp = new CInterpreter(ast, stdin);
    const result = interp.run();

    return {
      ok: true,
      stdout: result.stdout,
      stderr: '',
      exitCode: result.exitCode,
      durationMs: Date.now() - started,
    };
  } catch (err) {
    const prefix = err instanceof CompileError ? 'C Compile Error' : 'C Runtime Error';
    return {
      ok: false,
      stdout: '',
      stderr: `${prefix}: ${err.message}`,
      exitCode: 1,
      durationMs: Date.now() - started,
    };
  }
}
