// Self-contained pure-JS relational SQL engine for the Skill Nova Practice Lab compiler

function createInitialTables() {
  return {
    users: [
      { id: 1, name: 'Aarav Sharma', city: 'Bengaluru', plan: 'Pro', joined: '2026-01-12' },
      { id: 2, name: 'Maya Patel', city: 'Mumbai', plan: 'Free', joined: '2026-02-04' },
      { id: 3, name: 'Rohan Verma', city: 'Delhi', plan: 'Pro', joined: '2026-02-19' },
      { id: 4, name: 'Ananya Iyer', city: 'Chennai', plan: 'Enterprise', joined: '2026-03-01' },
      { id: 5, name: 'Kabir Nair', city: 'Pune', plan: 'Free', joined: '2026-03-15' },
    ],
    products: [
      { id: 101, title: 'SQL Mastery Course', category: 'Data', price: 49 },
      { id: 102, title: 'React Pro Kit', category: 'Frontend', price: 79 },
      { id: 103, title: 'Python ETL Bootcamp', category: 'Data', price: 59 },
      { id: 104, title: 'AI Agents Workshop', category: 'AI', price: 99 },
    ],
    orders: [
      { id: 1001, user_id: 1, product_id: 101, status: 'completed', amount: 49, created_at: '2026-03-02' },
      { id: 1002, user_id: 1, product_id: 103, status: 'completed', amount: 59, created_at: '2026-03-08' },
      { id: 1003, user_id: 2, product_id: 102, status: 'completed', amount: 79, created_at: '2026-03-10' },
      { id: 1004, user_id: 3, product_id: 104, status: 'pending', amount: 99, created_at: '2026-03-12' },
      { id: 1005, user_id: 4, product_id: 104, status: 'completed', amount: 99, created_at: '2026-03-18' },
      { id: 1006, user_id: 4, product_id: 101, status: 'completed', amount: 49, created_at: '2026-03-21' },
    ],
  };
}

function splitSqlStatements(sql) {
  const stmts = [];
  let cur = '';
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      cur += ch;
    } else if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      cur += ch;
    } else if (ch === ';' && !inSingle && !inDouble) {
      if (cur.trim()) stmts.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) stmts.push(cur.trim());
  return stmts;
}

function stripSqlComments(sql) {
  return sql
    .replace(/--[^\r\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .trim();
}

function splitCommaTopLevel(str) {
  const parts = [];
  let cur = '';
  let depth = 0;
  let inSingle = false;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === "'") inSingle = !inSingle;
    else if (!inSingle && ch === '(') depth += 1;
    else if (!inSingle && ch === ')') depth -= 1;
    else if (!inSingle && depth === 0 && ch === ',') {
      parts.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function parseLiteral(token) {
  const t = token.trim();
  if (/^NULL$/i.test(t)) return null;
  if (/^TRUE$/i.test(t)) return true;
  if (/^FALSE$/i.test(t)) return false;
  if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) {
    return t.slice(1, -1);
  }
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  return t;
}

function resolveCol(row, expr) {
  const e = expr.trim();
  if (e in row) return row[e];
  const dotIdx = e.indexOf('.');
  if (dotIdx > 0) {
    const short = e.slice(dotIdx + 1);
    if (e in row) return row[e];
    if (short in row) return row[short];
  }
  // Fallback lookup ignoring case or alias prefix
  const lower = e.toLowerCase();
  for (const k of Object.keys(row)) {
    if (k.toLowerCase() === lower || k.toLowerCase().endsWith(`.${lower}`)) {
      return row[k];
    }
  }
  return undefined;
}

function evalValueExpr(row, expr) {
  const e = expr.trim();
  const coalesceMatch = e.match(/^COALESCE\s*\((.+)\)$/i);
  if (coalesceMatch) {
    const args = splitCommaTopLevel(coalesceMatch[1]);
    for (const a of args) {
      const val = evalValueExpr(row, a);
      if (val !== null && val !== undefined) return val;
    }
    return null;
  }
  const roundMatch = e.match(/^ROUND\s*\((.+)\)$/i);
  if (roundMatch) {
    const args = splitCommaTopLevel(roundMatch[1]);
    const val = Number(evalValueExpr(row, args[0]));
    const digits = args[1] !== undefined ? Number(evalValueExpr(row, args[1])) : 0;
    if (Number.isNaN(val)) return null;
    return Number(val.toFixed(digits));
  }
  if (/^NULL$/i.test(e) || /^'.*'$/.test(e) || /^-?\d+(\.\d+)?$/.test(e)) {
    return parseLiteral(e);
  }
  const val = resolveCol(row, e);
  return val === undefined ? parseLiteral(e) : val;
}

function evalCondition(row, condStr) {
  const trimmed = condStr.trim();
  if (!trimmed) return true;

  // Handle OR at top level
  const orParts = splitLogical(trimmed, 'OR');
  if (orParts.length > 1) return orParts.some((p) => evalCondition(row, p));

  // Handle AND at top level
  const andParts = splitLogical(trimmed, 'AND');
  if (andParts.length > 1) return andParts.every((p) => evalCondition(row, p));

  if (trimmed.startsWith('(') && trimmed.endsWith(')')) {
    return evalCondition(row, trimmed.slice(1, -1));
  }

  let m = trimmed.match(/^(.+?)\s+IS\s+NOT\s+NULL$/i);
  if (m) return evalValueExpr(row, m[1]) != null;

  m = trimmed.match(/^(.+?)\s+IS\s+NULL$/i);
  if (m) return evalValueExpr(row, m[1]) == null;

  m = trimmed.match(/^(.+?)\s+NOT\s+IN\s*\((.+)\)$/i);
  if (m) {
    const lhs = evalValueExpr(row, m[1]);
    const list = splitCommaTopLevel(m[2]).map(parseLiteral);
    return !list.includes(lhs);
  }

  m = trimmed.match(/^(.+?)\s+IN\s*\((.+)\)$/i);
  if (m) {
    const lhs = evalValueExpr(row, m[1]);
    const list = splitCommaTopLevel(m[2]).map(parseLiteral);
    return list.includes(lhs);
  }

  m = trimmed.match(/^(.+?)\s+BETWEEN\s+(.+?)\s+AND\s+(.+)$/i);
  if (m) {
    const lhs = evalValueExpr(row, m[1]);
    const lo = evalValueExpr(row, m[2]);
    const hi = evalValueExpr(row, m[3]);
    return lhs != null && lhs >= lo && lhs <= hi;
  }

  m = trimmed.match(/^(.+?)\s+LIKE\s+(.+)$/i);
  if (m) {
    const lhs = String(evalValueExpr(row, m[1]) ?? '');
    const pat = String(parseLiteral(m[2]))
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/%/g, '.*')
      .replace(/_/g, '.');
    return new RegExp(`^${pat}$`, 'i').test(lhs);
  }

  m = trimmed.match(/^(.+?)\s*(=|!=|<>|>=|<=|>|<)\s*(.+)$/);
  if (m) {
    const lhs = evalValueExpr(row, m[1]);
    const op = m[2];
    const rhs = evalValueExpr(row, m[3]);
    if (lhs == null || rhs == null) return false;
    switch (op) {
      case '=': return lhs == rhs; // intentional loose compare for numeric strings
      case '!=':
      case '<>': return lhs != rhs;
      case '>': return lhs > rhs;
      case '<': return lhs < rhs;
      case '>=': return lhs >= rhs;
      case '<=': return lhs <= rhs;
      default: return false;
    }
  }

  throw new Error(`Unsupported SQL condition syntax near "${trimmed}"`);
}

function splitLogical(str, keyword) {
  const parts = [];
  let cur = '';
  let depth = 0;
  let inSingle = false;
  const upper = str.toUpperCase();
  const kwLen = keyword.length;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === "'") inSingle = !inSingle;
    else if (!inSingle && ch === '(') depth += 1;
    else if (!inSingle && ch === ')') depth -= 1;

    if (!inSingle && depth === 0) {
      const prevChar = i === 0 ? ' ' : str[i - 1];
      const nextChar = str[i + kwLen] || ' ';
      if (
        upper.slice(i, i + kwLen) === keyword &&
        /\s|\)/.test(prevChar) &&
        /\s|\(/.test(nextChar)
      ) {
        parts.push(cur.trim());
        cur = '';
        i += kwLen - 1;
        continue;
      }
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function evalAggregate(rows, expr) {
  const e = expr.trim();
  const coalesceAgg = e.match(/^COALESCE\s*\((.+)\)$/i);
  if (coalesceAgg) {
    const args = splitCommaTopLevel(coalesceAgg[1]);
    for (const a of args) {
      const val = hasAggregateExpr(a) ? evalAggregate(rows, a) : evalValueExpr(rows[0] || {}, a);
      if (val !== null && val !== undefined) return val;
    }
    return null;
  }

  let m = e.match(/^COUNT\s*\(\s*\*\s*\)$/i);
  if (m) return rows.length;

  m = e.match(/^COUNT\s*\(\s*DISTINCT\s+(.+?)\s*\)$/i);
  if (m) {
    const s = new Set(rows.map((r) => evalValueExpr(r, m[1])).filter((v) => v != null));
    return s.size;
  }

  m = e.match(/^(COUNT|SUM|AVG|MIN|MAX)\s*\((.+?)\)$/i);
  if (m) {
    const fn = m[1].toUpperCase();
    const inner = m[2].trim();
    const vals = rows.map((r) => evalValueExpr(r, inner)).filter((v) => v != null);
    if (fn === 'COUNT') return vals.length;
    if (vals.length === 0) return null;
    if (fn === 'SUM') return vals.reduce((acc, v) => acc + Number(v), 0);
    if (fn === 'AVG') return vals.reduce((acc, v) => acc + Number(v), 0) / vals.length;
    if (fn === 'MIN') return vals.reduce((a, b) => (b < a ? b : a), vals[0]);
    if (fn === 'MAX') return vals.reduce((a, b) => (b > a ? b : a), vals[0]);
  }

  const roundAgg = e.match(/^ROUND\s*\(\s*(COUNT|SUM|AVG|MIN|MAX)\s*\((.+?)\)\s*,\s*(\d+)\s*\)$/i);
  if (roundAgg) {
    const raw = evalAggregate(rows, `${roundAgg[1]}(${roundAgg[2]})`);
    if (raw == null) return null;
    return Number(Number(raw).toFixed(Number(roundAgg[3])));
  }

  return rows.length > 0 ? evalValueExpr(rows[0], e) : null;
}

function hasAggregateExpr(str) {
  return /\b(COUNT|SUM|AVG|MIN|MAX)\s*\(/i.test(str);
}

function formatAsciiTable(columns, rows) {
  if (!columns || columns.length === 0) return '(0 columns)';
  const stringRows = rows.map((r) => columns.map((c) => (r[c] === null || r[c] === undefined ? 'NULL' : String(r[c]))));
  const widths = columns.map((col, idx) =>
    Math.max(col.length, ...stringRows.map((sr) => sr[idx].length))
  );
  const line = (cells) => `| ${cells.map((c, i) => c.padEnd(widths[i], ' ')).join(' | ')} |`;
  const sep = `+-${widths.map((w) => '-'.repeat(w)).join('-+-')}-+`;
  return [sep, line(columns), sep, ...stringRows.map(line), sep].join('\n');
}

function runSelect(tables, sql) {
  // Parse clauses cleanly using case-insensitive top-level markers
  const clean = sql.replace(/\s+/g, ' ').trim();
  const selectMatch = clean.match(/^SELECT\s+(DISTINCT\s+)?(.+?)\s+FROM\s+(.+)$/i);
  if (!selectMatch) {
    throw new Error('Invalid SELECT query. Expected format: SELECT <columns> FROM <table> ...');
  }

  const isDistinct = Boolean(selectMatch[1]);
  const selectClause = selectMatch[2].trim();
  let remainder = selectMatch[3].trim();

  // Extract LIMIT, ORDER BY, HAVING, GROUP BY, WHERE from end to start
  let limitVal = null;
  let m = remainder.match(/^(.+?)\s+LIMIT\s+(\d+)$/i);
  if (m) {
    remainder = m[1].trim();
    limitVal = Number(m[2]);
  }

  let orderByClause = null;
  m = remainder.match(/^(.+?)\s+ORDER\s+BY\s+(.+)$/i);
  if (m) {
    remainder = m[1].trim();
    orderByClause = m[2].trim();
  }

  let havingClause = null;
  m = remainder.match(/^(.+?)\s+HAVING\s+(.+)$/i);
  if (m) {
    remainder = m[1].trim();
    havingClause = m[2].trim();
  }

  let groupByClause = null;
  m = remainder.match(/^(.+?)\s+GROUP\s+BY\s+(.+)$/i);
  if (m) {
    remainder = m[1].trim();
    groupByClause = m[2].trim();
  }

  let whereClause = null;
  m = remainder.match(/^(.+?)\s+WHERE\s+(.+)$/i);
  if (m) {
    remainder = m[1].trim();
    whereClause = m[2].trim();
  }

  // Parse FROM + optional JOINs without splitting inside "INNER JOIN" / "LEFT JOIN"
  const joinSegments = remainder
    .replace(/\s+(LEFT\s+JOIN|INNER\s+JOIN|JOIN)\s+/gi, '\n__JOIN__$1 ')
    .split('\n__JOIN__');
  const baseMatch = joinSegments[0].trim().match(/^([a-zA-Z_][\w]*)(?:\s+(?:AS\s+)?([a-zA-Z_][\w]*))?$/i);
  if (!baseMatch) throw new Error(`Invalid FROM table clause: "${joinSegments[0]}"`);

  const baseName = baseMatch[1].toLowerCase();
  const baseAlias = (baseMatch[2] || baseName).toLowerCase();
  if (!tables[baseName]) {
    throw new Error(`Table "${baseName}" does not exist. Available tables: ${Object.keys(tables).join(', ')}`);
  }

  let workingRows = tables[baseName].map((r) => {
    const tagged = { ...r };
    for (const [k, v] of Object.entries(r)) {
      tagged[`${baseAlias}.${k}`] = v;
    }
    return tagged;
  });

  const baseColKeys = Object.keys(tables[baseName][0] || {});

  for (let i = 1; i < joinSegments.length; i++) {
    const jm = joinSegments[i].trim().match(/^(LEFT\s+JOIN|INNER\s+JOIN|JOIN)\s+([a-zA-Z_][\w]*)(?:\s+(?:AS\s+)?([a-zA-Z_][\w]*))?\s+ON\s+(.+)$/i);
    if (!jm) throw new Error(`Invalid JOIN syntax: "${joinSegments[i]}"`);
    const isLeft = jm[1].toUpperCase().startsWith('LEFT');
    const rightName = jm[2].toLowerCase();
    const rightAlias = (jm[3] || rightName).toLowerCase();
    const onExpr = jm[4].trim();
    if (!tables[rightName]) {
      throw new Error(`Joined table "${rightName}" does not exist.`);
    }

    const rightRows = tables[rightName];
    const nextWorking = [];
    const rightSampleCols = Object.keys(rightRows[0] || {});

    for (const leftRow of workingRows) {
      let matchedAny = false;
      for (const rightRow of rightRows) {
        const combined = { ...leftRow };
        for (const [k, v] of Object.entries(rightRow)) {
          if (!(k in combined)) combined[k] = v;
          combined[`${rightAlias}.${k}`] = v;
        }
        if (evalCondition(combined, onExpr)) {
          matchedAny = true;
          nextWorking.push(combined);
        }
      }
      if (isLeft && !matchedAny) {
        const padded = { ...leftRow };
        for (const k of rightSampleCols) {
          padded[`${rightAlias}.${k}`] = null;
          if (!(k in padded)) padded[k] = null;
        }
        nextWorking.push(padded);
      }
    }
    workingRows = nextWorking;
  }

  if (whereClause) {
    workingRows = workingRows.filter((r) => evalCondition(r, whereClause));
  }

  const selectItems =
    selectClause === '*'
      ? baseColKeys.map((k) => ({ expr: k, alias: k }))
      : splitCommaTopLevel(selectClause).map((item) => {
          const asMatch = item.match(/^(.+?)\s+AS\s+([a-zA-Z_][\w]*)$/i);
          if (asMatch) return { expr: asMatch[1].trim(), alias: asMatch[2].trim() };
          const cleanCol = item.includes('(') ? item.trim() : item.trim().split('.').pop();
          return { expr: item.trim(), alias: cleanCol };
        });

  const isAggQuery = Boolean(groupByClause) || selectItems.some((s) => hasAggregateExpr(s.expr));
  let resultRows = [];

  if (isAggQuery) {
    const groupKeys = groupByClause ? splitCommaTopLevel(groupByClause) : [];
    const groups = new Map();
    if (groupKeys.length === 0) {
      groups.set('__all__', workingRows);
    } else {
      for (const r of workingRows) {
        const keyTuple = groupKeys.map((gk) => evalValueExpr(r, gk));
        const keyStr = JSON.stringify(keyTuple);
        if (!groups.has(keyStr)) groups.set(keyStr, []);
        groups.get(keyStr).push(r);
      }
    }

    for (const grpRows of groups.values()) {
      if (havingClause) {
        // Support aggregate comparisons in HAVING cleanly
        const normalizedHaving = havingClause.replace(/\b(COUNT|SUM|AVG|MIN|MAX)\s*\([^)]+\)/gi, (agg) => {
          const val = evalAggregate(grpRows, agg);
          return val === null ? 'NULL' : String(val);
        });
        if (!evalCondition(grpRows[0] || {}, normalizedHaving)) continue;
      }
      const out = {};
      for (const si of selectItems) {
        out[si.alias] = hasAggregateExpr(si.expr)
          ? evalAggregate(grpRows, si.expr)
          : evalValueExpr(grpRows[0] || {}, si.expr);
      }
      resultRows.push(out);
    }
  } else {
    resultRows = workingRows.map((r) => {
      const out = {};
      for (const si of selectItems) {
        out[si.alias] = evalValueExpr(r, si.expr);
      }
      return out;
    });
  }

  if (isDistinct) {
    const seen = new Set();
    resultRows = resultRows.filter((r) => {
      const k = JSON.stringify(r);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  if (orderByClause) {
    const orderSpecs = splitCommaTopLevel(orderByClause).map((o) => {
      const parts = o.trim().split(/\s+/);
      const dir = parts[1]?.toUpperCase() === 'DESC' ? -1 : 1;
      return { col: parts[0], dir };
    });
    resultRows.sort((a, b) => {
      for (const spec of orderSpecs) {
        const va = resolveCol(a, spec.col);
        const vb = resolveCol(b, spec.col);
        if (va === vb) continue;
        if (va == null) return 1;
        if (vb == null) return -1;
        return va > vb ? spec.dir : -spec.dir;
      }
      return 0;
    });
  }

  if (limitVal !== null && limitVal >= 0) {
    resultRows = resultRows.slice(0, limitVal);
  }

  const columns = selectItems.map((s) => s.alias);
  return { columns, rows: resultRows };
}

export function executeSqlSandbox(rawSql = '') {
  const started = Date.now();
  const cleaned = stripSqlComments(rawSql);
  if (!cleaned) {
    return {
      ok: false,
      stdout: '',
      stderr: 'Please enter a SQL query to run.',
      tables: createInitialTables(),
      columns: [],
      rows: [],
      durationMs: Date.now() - started,
    };
  }

  const tables = createInitialTables();
  const statements = splitSqlStatements(cleaned);
  let lastResult = null;
  const outputBlocks = [];

  try {
    for (const stmt of statements) {
      const upper = stmt.toUpperCase().trim();
      if (upper === 'SHOW TABLES') {
        const cols = ['table_name', 'row_count'];
        const rows = Object.entries(tables).map(([name, list]) => ({
          table_name: name,
          row_count: list.length,
        }));
        lastResult = { columns: cols, rows };
        outputBlocks.push(formatAsciiTable(cols, rows));
      } else if (upper.startsWith('CREATE TABLE')) {
        const cm = stmt.match(/^CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z_][\w]*)\s*\(/i);
        if (!cm) throw new Error('Invalid CREATE TABLE statement.');
        const tName = cm[1].toLowerCase();
        tables[tName] = [];
        outputBlocks.push(`Table "${tName}" created cleanly.`);
      } else if (upper.startsWith('INSERT INTO')) {
        const im = stmt.match(/^INSERT\s+INTO\s+([a-zA-Z_][\w]*)\s*\(([^)]+)\)\s*VALUES\s*(.+)$/i);
        if (!im) throw new Error('Invalid INSERT INTO statement. Use: INSERT INTO tbl (col1, col2) VALUES (v1, v2)');
        const tName = im[1].toLowerCase();
        if (!tables[tName]) throw new Error(`Table "${tName}" does not exist.`);
        const cols = splitCommaTopLevel(im[2]).map((c) => c.trim());
        const tupleMatches = [...im[3].matchAll(/\(([^)]+)\)/g)];
        if (tupleMatches.length === 0) throw new Error('No VALUES tuples found.');
        for (const tm of tupleMatches) {
          const vals = splitCommaTopLevel(tm[1]).map(parseLiteral);
          const row = {};
          cols.forEach((c, idx) => {
            row[c] = vals[idx] ?? null;
          });
          tables[tName].push(row);
        }
        outputBlocks.push(`Inserted ${tupleMatches.length} row(s) into "${tName}".`);
      } else if (upper.startsWith('DELETE FROM')) {
        const dm = stmt.match(/^DELETE\s+FROM\s+([a-zA-Z_][\w]*)(?:\s+WHERE\s+(.+))?$/i);
        if (!dm) throw new Error('Invalid DELETE FROM syntax.');
        const tName = dm[1].toLowerCase();
        if (!tables[tName]) throw new Error(`Table "${tName}" does not exist.`);
        const before = tables[tName].length;
        tables[tName] = dm[2] ? tables[tName].filter((r) => !evalCondition(r, dm[2])) : [];
        outputBlocks.push(`Deleted ${before - tables[tName].length} row(s) from "${tName}".`);
      } else if (upper.startsWith('SELECT')) {
        const res = runSelect(tables, stmt);
        lastResult = res;
        outputBlocks.push(`${formatAsciiTable(res.columns, res.rows)}\n(${res.rows.length} row(s))`);
      } else {
        throw new Error(`Unsupported SQL statement "${stmt.slice(0, 40)}..."`);
      }
    }

    return {
      ok: true,
      stdout: outputBlocks.join('\n\n'),
      stderr: '',
      columns: lastResult?.columns || [],
      rows: lastResult?.rows || [],
      tables: Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length])),
      durationMs: Date.now() - started,
    };
  } catch (err) {
    return {
      ok: false,
      stdout: outputBlocks.join('\n\n'),
      stderr: `SQL Error: ${err.message}`,
      columns: [],
      rows: [],
      durationMs: Date.now() - started,
    };
  }
}
