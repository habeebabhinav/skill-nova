import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { stripTypeScriptTypes } from 'node:module';
import { executeSqlSandbox } from './sqlSandboxEngine.js';
import { executeCSandbox } from './cSandboxEngine.js';

const execFileAsync = promisify(execFile);

const JS_WORKER_HARNESS = `
const vm = require('node:vm');
const util = require('node:util');

const code = process.env.SKILLNOVA_CODE || '';
const stdinText = process.env.SKILLNOVA_STDIN || '';
const stdinLines = stdinText.split(/\\r?\\n/);
let stdinCursor = 0;

const logs = [];
const errs = [];
const formatArgs = (args) => args.map((a) => (typeof a === 'string' ? a : util.inspect(a, { depth: 4, colors: false }))).join(' ');

const sandboxConsole = {
  log: (...args) => logs.push(formatArgs(args)),
  info: (...args) => logs.push(formatArgs(args)),
  warn: (...args) => logs.push('[warn] ' + formatArgs(args)),
  error: (...args) => errs.push(formatArgs(args)),
};

const context = vm.createContext({
  console: sandboxConsole,
  Math,
  JSON,
  Date,
  Array,
  Object,
  String,
  Number,
  Boolean,
  Set,
  Map,
  WeakMap,
  WeakSet,
  RegExp,
  Error,
  TypeError,
  RangeError,
  SyntaxError,
  Promise,
  parseInt,
  parseFloat,
  isNaN,
  isFinite,
  encodeURIComponent,
  decodeURIComponent,
  stdin: stdinText,
  readLine: () => (stdinCursor < stdinLines.length ? stdinLines[stdinCursor++] : ''),
});

(async () => {
  try {
    const script = new vm.Script(code, { filename: 'practice_solution.js' });
    const result = script.runInContext(context, { timeout: 1800 });
    if (result && typeof result.then === 'function') {
      await Promise.race([
        result,
        new Promise((_, reject) => setTimeout(() => reject(new Error('Async execution timed out (1.8s limit).')), 1800)),
      ]);
    }
    await new Promise((r) => setTimeout(r, 15));
    process.stdout.write(JSON.stringify({ ok: errs.length === 0, stdout: logs.join('\\n'), stderr: errs.join('\\n') }));
  } catch (err) {
    process.stdout.write(JSON.stringify({ ok: false, stdout: logs.join('\\n'), stderr: err?.stack || err?.message || String(err) }));
  }
})();
`;

async function runIsolatedJs(jsCode, stdin = '') {
  const started = Date.now();
  try {
    const { stdout } = await execFileAsync(process.execPath, ['-e', JS_WORKER_HARNESS], {
      timeout: 2800,
      maxBuffer: 256 * 1024,
      env: {
        PATH: process.env.PATH,
        SKILLNOVA_CODE: jsCode,
        SKILLNOVA_STDIN: stdin,
      },
    });
    const parsed = JSON.parse(stdout || '{}');
    return {
      ok: Boolean(parsed.ok),
      stdout: parsed.stdout || '',
      stderr: parsed.stderr || '',
      durationMs: Date.now() - started,
    };
  } catch (err) {
    const timedOut = err?.killed || err?.signal === 'SIGTERM';
    return {
      ok: false,
      stdout: '',
      stderr: timedOut
        ? 'Execution timed out after 2.8 seconds (check for infinite loops).'
        : err?.message || 'Runtime execution error.',
      durationMs: Date.now() - started,
    };
  }
}

export async function runCodeWithCompiler({ language, code = '', stdin = '' }) {
  const lang = String(language || '').toLowerCase().trim();
  const source = String(code || '');

  if (!source.trim()) {
    return {
      ok: false,
      language: lang,
      stdout: '',
      stderr: 'Code editor is empty. Write some code before clicking Run.',
      durationMs: 0,
    };
  }

  if (source.length > 35000) {
    return {
      ok: false,
      language: lang,
      stdout: '',
      stderr: 'Code exceeds 35,000 character sandbox limit.',
      durationMs: 0,
    };
  }

  if (lang === 'javascript' || lang === 'js') {
    const res = await runIsolatedJs(source, stdin);
    return {
      ...res,
      language: 'javascript',
      compilerInfo: `Node.js ${process.version} Isolated VM`,
    };
  }

  if (lang === 'typescript' || lang === 'ts') {
    const started = Date.now();
    let compiledJs = '';
    try {
      compiledJs = stripTypeScriptTypes(source, { mode: 'transform' });
    } catch (compileErr) {
      return {
        ok: false,
        language: 'typescript',
        compilerInfo: `Node.js ${process.version} TypeScript Compiler`,
        stdout: '',
        stderr: `TypeScript Compile Error: ${compileErr?.message || String(compileErr)}`,
        compiledJs: '',
        durationMs: Date.now() - started,
      };
    }

    const res = await runIsolatedJs(compiledJs, stdin);
    return {
      ...res,
      language: 'typescript',
      compiledJs,
      compilerInfo: `Node.js ${process.version} TypeScript Compiler`,
    };
  }

  if (lang === 'sql') {
    const res = executeSqlSandbox(source);
    return {
      ...res,
      language: 'sql',
      compilerInfo: 'Skill Nova Relational SQL Sandbox (Preloaded users, products, orders)',
    };
  }

  if (lang === 'c' || lang === 'c99' || lang === 'clang') {
    const res = executeCSandbox(source, stdin);
    return {
      ...res,
      language: 'c',
      compilerInfo: 'Skill Nova C99 Compiler & Sandboxed Runner',
    };
  }

  if (lang === 'python' || lang === 'py') {
    return {
      ok: true,
      language: 'python',
      clientRuntime: 'pyodide',
      compilerInfo: 'CPython WebAssembly (Pyodide Browser Compiler)',
      stdout: '',
      stderr: '',
      durationMs: 0,
    };
  }

  if (lang === 'html' || lang === 'web') {
    return {
      ok: true,
      language: 'html',
      clientRuntime: 'iframe',
      compilerInfo: 'Live Sandboxed Browser HTML/CSS/JS Preview',
      stdout: '',
      stderr: '',
      durationMs: 0,
    };
  }

  return {
    ok: false,
    language: lang,
    stdout: '',
    stderr: `Unsupported compiler language "${language}". Supported: c, python, javascript, typescript, sql, html.`,
    durationMs: 0,
  };
}
