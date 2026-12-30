import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Code2,
  Cpu,
  Database,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  Globe,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Table2,
  Terminal,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const COMPILERS = [
  {
    id: 'python',
    label: 'Python 3',
    badge: 'CPython WASM',
    ext: 'main.py',
    icon: Terminal,
    starter: `# Skill Nova Python 3 Compiler (CPython WebAssembly)
def greet(name, skills):
    print(f"Hello {name}! Practicing {len(skills)} core skills.")
    for idx, sk in enumerate(skills, start=1):
        print(f"  {idx}. {sk}")

greet("Developer", ["Python", "SQL", "Algorithms"])
`,
  },
  {
    id: 'c',
    label: 'C (C99)',
    badge: 'Built-in C99',
    ext: 'main.c',
    icon: Cpu,
    starter: `#include <stdio.h>

void swap(int *a, int *b) {
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

int main(void) {
    int x = 10, y = 25;
    swap(&x, &y);
    printf("After swap: x = %d, y = %d\\n", x, y);

    int nums[] = {2, 4, 6, 8};
    int sum = 0;
    for (int i = 0; i < 4; i++) {
        sum += nums[i];
    }
    printf("Array sum = %d\\n", sum);
    return 0;
}
`,
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    badge: 'Node v24 VM',
    ext: 'index.js',
    icon: FileCode2,
    starter: `// Skill Nova JavaScript Compiler (Node.js Isolated VM)
const scores = [72, 85, 91, 64];
const above80 = scores.filter((s) => s >= 80);
const avg = (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1);

console.log("Scores >= 80:", above80);
console.log("Average score:", avg);
`,
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    badge: 'TS Compiler + Node',
    ext: 'app.ts',
    icon: Code2,
    starter: `// Skill Nova TypeScript Compiler
interface SkillGap {
  name: string;
  current: number;
  target: number;
}

const gaps: SkillGap[] = [
  { name: "TypeScript", current: 68, target: 85 },
  { name: "SQL", current: 74, target: 85 },
];

for (const g of gaps) {
  console.log(\`\${g.name}: +\${g.target - g.current}% needed\`);
}
`,
  },
  {
    id: 'sql',
    label: 'SQL Engine',
    badge: 'Relational DB',
    ext: 'query.sql',
    icon: Database,
    starter: `-- Skill Nova SQL Compiler (Preloaded tables: users, products, orders)
SELECT
  u.name,
  u.plan,
  COUNT(o.id) AS completed_orders,
  COALESCE(SUM(o.amount), 0) AS lifetime_spend
FROM users u
LEFT JOIN orders o ON u.id = o.user_id AND o.status = 'completed'
GROUP BY u.name, u.plan
ORDER BY lifetime_spend DESC;
`,
  },
  {
    id: 'html',
    label: 'HTML / CSS / JS',
    badge: 'Live Web Preview',
    ext: 'index.html',
    icon: Globe,
    starter: `<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; background: #f4f7fc; margin: 0; }
    .box { max-width: 420px; background: #fff; border-radius: 16px; padding: 20px; box-shadow: 0 10px 25px rgba(15,23,42,0.08); border: 1px solid #e2e8f0; }
    h2 { margin: 0 0 8px; color: #1e293b; }
    button { background: linear-gradient(90deg, #2563eb, #7c3aed); color: #fff; border: 0; padding: 9px 16px; border-radius: 10px; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body>
  <div class="box">
    <h2>Live Web Compiler</h2>
    <p id="msg" style="color:#475569;font-size:14px;">Click below to test DOM + CSS + JS interactively.</p>
    <button onclick="inc()">Clicked <span id="cnt">0</span> times</button>
  </div>
  <script>
    let n = 0;
    function inc() {
      n += 1;
      document.getElementById('cnt').textContent = n;
      console.log('Button clicked count:', n);
    }
  </script>
</body>
</html>`,
  },
];

let pyodideLoaderPromise = null;

async function ensurePyodideLoaded() {
  if (window.__skillNovaPyodide) return window.__skillNovaPyodide;
  if (!pyodideLoaderPromise) {
    pyodideLoaderPromise = new Promise((resolve, reject) => {
      if (window.loadPyodide) {
        window
          .loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/' })
          .then((py) => {
            window.__skillNovaPyodide = py;
            resolve(py);
          })
          .catch(reject);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
      script.async = true;
      script.onload = async () => {
        try {
          const py = await window.loadPyodide({
            indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/',
          });
          window.__skillNovaPyodide = py;
          resolve(py);
        } catch (err) {
          pyodideLoaderPromise = null;
          reject(err);
        }
      };
      script.onerror = () => {
        pyodideLoaderPromise = null;
        reject(new Error('Could not load Python WebAssembly compiler (check internet connection).'));
      };
      document.head.appendChild(script);
    });
  }
  return pyodideLoaderPromise;
}

function buildHtmlPreviewDoc(rawHtml) {
  const bridge = `<script>
    (function () {
      const send = (level, args) => {
        try {
          parent.postMessage({ source: 'skillnova-preview', level, text: args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') }, '*');
        } catch (_) {}
      };
      const origLog = console.log;
      const origErr = console.error;
      console.log = (...a) => { send('log', a); origLog.apply(console, a); };
      console.error = (...a) => { send('error', a); origErr.apply(console, a); };
      window.addEventListener('error', (e) => send('error', [e.message || 'Script error']));
    })();
  </script>`;
  if (rawHtml.includes('<head>')) return rawHtml.replace('<head>', `<head>${bridge}`);
  return `${bridge}\n${rawHtml}`;
}

export default function PracticePage() {
  const { showToast } = useAuth();
  const [searchParams] = useSearchParams();
  const iframeRef = useRef(null);

  const [language, setLanguage] = useState(() => {
    const paramLang = (searchParams.get('lang') || '').toLowerCase();
    return COMPILERS.some((c) => c.id === paramLang) ? paramLang : 'python';
  });

  const [codeByLang, setCodeByLang] = useState(() =>
    Object.fromEntries(COMPILERS.map((c) => [c.id, c.starter]))
  );
  const [stdinText, setStdinText] = useState('');
  const [showStdin, setShowStdin] = useState(false);

  const [running, setRunning] = useState(false);
  const [pyodideLoading, setPyodideLoading] = useState(false);
  const [output, setOutput] = useState({
    ok: true,
    stdout: '',
    stderr: '',
    columns: [],
    rows: [],
    compiledJs: '',
    compilerInfo: '',
    durationMs: null,
  });
  const [outputTab, setOutputTab] = useState('console'); // 'console' | 'table' | 'compiledJs' | 'preview'
  const [htmlDoc, setHtmlDoc] = useState('');

  // Non-Repeatable Challenge State
  const [challenges, setChallenges] = useState([]);
  const [activeChallenge, setActiveChallenge] = useState(null);
  const [showChallengeSolution, setShowChallengeSolution] = useState(false);
  const [loadingChallenge, setLoadingChallenge] = useState(false);
  const [checkingChallenge, setCheckingChallenge] = useState(false);
  const [showSqlSchema, setShowSqlSchema] = useState(false);

  const activeCompiler = useMemo(
    () => COMPILERS.find((c) => c.id === language) || COMPILERS[0],
    [language]
  );

  const currentCode = codeByLang[language] ?? '';

  useEffect(() => {
    apiRequest('/api/practice/challenges')
      .then((res) => setChallenges(res.challenges || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const paramLang = (searchParams.get('lang') || '').toLowerCase();
    if (paramLang && COMPILERS.some((c) => c.id === paramLang)) {
      setLanguage(paramLang);
    }
  }, [searchParams]);

  useEffect(() => {
    const onMsg = (ev) => {
      if (ev?.data?.source !== 'skillnova-preview') return;
      setOutput((prev) => ({
        ...prev,
        ok: ev.data.level !== 'error',
        stdout:
          ev.data.level === 'error'
            ? prev.stdout
            : `${prev.stdout ? `${prev.stdout}\n` : ''}${ev.data.text}`,
        stderr:
          ev.data.level === 'error'
            ? `${prev.stderr ? `${prev.stderr}\n` : ''}${ev.data.text}`
            : prev.stderr,
      }));
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  const handleSelectLanguage = (nextLang) => {
    setLanguage(nextLang);
    setActiveChallenge(null);
    setShowChallengeSolution(false);
    setOutputTab(nextLang === 'html' ? 'preview' : 'console');
  };

  const handleRunCode = async () => {
    setRunning(true);
    const code = currentCode;

    try {
      if (language === 'html') {
        setHtmlDoc(buildHtmlPreviewDoc(code));
        setOutputTab('preview');
        const previewRes = {
          ok: true,
          stdout: '[Live Preview rendered cleanly]',
          stderr: '',
          columns: [],
          rows: [],
          compiledJs: '',
          compilerInfo: 'Live Sandboxed HTML/CSS/JS Compiler',
          durationMs: 1,
        };
        setOutput(previewRes);
        return previewRes;
      }

      if (language === 'python') {
        const started = performance.now();
        setPyodideLoading(true);
        const py = await ensurePyodideLoaded();
        setPyodideLoading(false);

        const outLines = [];
        const errLines = [];
        const stdinQueue = stdinText.split(/\r?\n/);
        let stdinIdx = 0;

        py.setStdout({ batched: (line) => outLines.push(line) });
        py.setStderr({ batched: (line) => errLines.push(line) });
        py.setStdin({
          stdin: () => (stdinIdx < stdinQueue.length ? stdinQueue[stdinIdx++] : ''),
        });

        try {
          await py.runPythonAsync(code);
          const durationMs = Math.max(1, Math.round(performance.now() - started));
          setOutputTab('console');
          const pyRes = {
            ok: errLines.length === 0,
            stdout: outLines.join('\n'),
            stderr: errLines.join('\n'),
            columns: [],
            rows: [],
            compiledJs: '',
            compilerInfo: 'CPython 3.12 WebAssembly (Pyodide)',
            durationMs,
          };
          setOutput(pyRes);
          return pyRes;
        } catch (pyErr) {
          const durationMs = Math.max(1, Math.round(performance.now() - started));
          setOutputTab('console');
          const pyErrRes = {
            ok: false,
            stdout: outLines.join('\n'),
            stderr: pyErr?.message || String(pyErr),
            columns: [],
            rows: [],
            compiledJs: '',
            compilerInfo: 'CPython 3.12 WebAssembly (Pyodide)',
            durationMs,
          };
          setOutput(pyErrRes);
          return pyErrRes;
        }
      }

      // JavaScript, TypeScript, SQL, C -> backend compiler execution API
      const res = await apiRequest('/api/practice/run', {
        method: 'POST',
        body: { language, code, stdin: stdinText },
      });

      const normalized = {
        ok: Boolean(res.ok),
        stdout: res.stdout || '',
        stderr: res.stderr || '',
        columns: res.columns || [],
        rows: res.rows || [],
        compiledJs: res.compiledJs || '',
        compilerInfo: res.compilerInfo || '',
        durationMs: res.durationMs ?? null,
      };
      setOutput(normalized);

      if (language === 'sql' && Array.isArray(res.rows) && res.rows.length > 0) {
        setOutputTab('table');
      } else {
        setOutputTab('console');
      }
      return normalized;
    } catch (err) {
      setPyodideLoading(false);
      setOutputTab('console');
      const errOut = {
        ok: false,
        stdout: '',
        stderr: err.message || 'Execution failed.',
        columns: [],
        rows: [],
        compiledJs: '',
        compilerInfo: activeCompiler.badge,
        durationMs: null,
      };
      setOutput(errOut);
      return errOut;
    } finally {
      setRunning(false);
    }
  };

  const handleLoadNextChallenge = async () => {
    setLoadingChallenge(true);
    try {
      const res = await apiRequest('/api/practice/challenges/next-unseen', {
        method: 'POST',
        body: { language: 'all', currentChallengeId: activeChallenge?.id || '' },
      });
      const ch = res.challenge;
      if (ch) {
        setChallenges(res.challenges || []);
        setActiveChallenge(ch);
        setShowChallengeSolution(false);
        setLanguage(ch.language);
        setCodeByLang((prev) => ({ ...prev, [ch.language]: ch.starterCode }));
        setOutputTab(ch.language === 'html' ? 'preview' : 'console');
        setOutput({
          ok: true,
          stdout: '',
          stderr: '',
          columns: [],
          rows: [],
          compiledJs: '',
          compilerInfo: '',
          durationMs: null,
        });
        showToast(`Loaded unseen challenge: ${ch.title}`);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingChallenge(false);
    }
  };

  const handleCheckOutputAgainstChallenge = async () => {
    if (!activeChallenge) return;
    setCheckingChallenge(true);
    try {
      const freshOut = await handleRunCode();
      const combinedOut = `${freshOut?.stdout || ''}\n${JSON.stringify(freshOut?.rows || [])}`;
      const res = await apiRequest(`/api/practice/challenges/${activeChallenge.id}/solve`, {
        method: 'POST',
        body: { output: combinedOut, code: currentCode },
      });
      setChallenges(res.challenges || []);
      if (res.passed) {
        setActiveChallenge((prev) => (prev ? { ...prev, solved: true } : prev));
        showToast(res.message);
      } else {
        showToast(res.message, 'info');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCheckingChallenge(false);
    }
  };

  const handleEditorKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.target;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = `${currentCode.slice(0, start)}  ${currentCode.slice(end)}`;
      setCodeByLang((prev) => ({ ...prev, [language]: next }));
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRunCode();
    }
  };

  const handleDownloadCode = () => {
    const blob = new Blob([currentCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeCompiler.ext;
    a.click();
    URL.revokeObjectURL(url);
  };

  const solvedCount = challenges.filter((c) => c.solved).length;

  return (
    <div className="space-y-6">
      {/* Top Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-violet-900 text-white p-6 shadow-[0_16px_34px_-12px_rgba(30,27,75,0.55),inset_0_1px_0_rgba(255,255,255,0.2)]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-indigo-200">
              <Terminal className="w-3.5 h-3.5" />
              Multi-Language Practice Lab &amp; Built-In Compilers
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Write, Compile &amp; Test Your Own Code
            </h1>
            <p className="text-sm text-indigo-100/90">
              Experiment freely in Python 3, C, JavaScript, TypeScript, SQL, or HTML/CSS/JS — or tackle non-repeating coding challenges matched to Skill Nova tracks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-center">
              <div className="font-display text-xl font-extrabold tabular-nums">
                {solvedCount}/{challenges.length || 13}
              </div>
              <div className="text-[11px] text-indigo-200">Challenges Solved</div>
            </div>
            <button
              type="button"
              onClick={handleLoadNextChallenge}
              disabled={loadingChallenge}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-violet-500 text-white text-xs font-bold shadow-depth-btn hover:-translate-y-px active:translate-y-px transition-all cursor-pointer"
            >
              {loadingChallenge ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
              Next Fresh Challenge
            </button>
          </div>
        </div>
      </div>

      {/* Compiler Selector Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {COMPILERS.map((comp) => {
            const Icon = comp.icon;
            const active = language === comp.id;
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => handleSelectLanguage(comp.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-depth-btn'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{comp.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  {comp.badge}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {language === 'sql' && (
            <button
              type="button"
              onClick={() => setShowSqlSchema((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
            >
              <Table2 className="w-3.5 h-3.5" />
              {showSqlSchema ? 'Hide Tables' : 'SQL Tables'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowStdin((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            Stdin Input
          </button>
          <button
            type="button"
            onClick={() => {
              setCodeByLang((prev) => ({
                ...prev,
                [language]: activeChallenge?.language === language ? activeChallenge.starterCode : activeCompiler.starter,
              }));
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={handleDownloadCode}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> {activeCompiler.ext}
          </button>
        </div>
      </div>

      {/* Optional SQL Schema Drawer */}
      {language === 'sql' && showSqlSchema && (
        <div className="bg-white rounded-2xl border border-indigo-200/80 p-4 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="font-bold text-indigo-700 mb-1">users (5 rows)</div>
            <div className="font-mono text-slate-600">id, name, city, plan, joined</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="font-bold text-indigo-700 mb-1">products (4 rows)</div>
            <div className="font-mono text-slate-600">id, title, category, price</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="font-bold text-indigo-700 mb-1">orders (6 rows)</div>
            <div className="font-mono text-slate-600">id, user_id, product_id, status, amount, created_at</div>
          </div>
        </div>
      )}

      {/* Active Challenge Brief (when user selects or cycles an unseen challenge) */}
      {activeChallenge && (
        <div className="bg-white rounded-2xl border border-indigo-200 p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700">
                {activeChallenge.skill}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 uppercase">
                {activeChallenge.difficulty}
              </span>
              {activeChallenge.solved && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Solved
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {activeChallenge.solutionCode && (
                <button
                  type="button"
                  onClick={() => setShowChallengeSolution((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  {showChallengeSolution ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showChallengeSolution ? 'Hide Solution' : 'Solution'}
                </button>
              )}
              <button
                type="button"
                onClick={handleCheckOutputAgainstChallenge}
                disabled={checkingChallenge}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" /> Verify Output &amp; Mark Solved
              </button>
              <button
                type="button"
                onClick={() => setActiveChallenge(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-1 cursor-pointer"
              >
                Exit Challenge
              </button>
            </div>
          </div>
          <h2 className="font-display font-bold text-lg text-slate-900">{activeChallenge.title}</h2>
          <p className="text-sm text-slate-600">{activeChallenge.prompt}</p>
          {showChallengeSolution && activeChallenge.solutionCode && (
            <pre className="bg-slate-950 text-emerald-100 rounded-xl p-3.5 text-xs font-mono overflow-x-auto">
              <code>{activeChallenge.solutionCode}</code>
            </pre>
          )}
        </div>
      )}

      {/* Main Split IDE: Left Code Editor + Right Compiler Output / Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Code Editor Card */}
        <div className="lg:col-span-7 bg-slate-950 rounded-2xl border border-slate-800 shadow-depth-card overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500/80" />
              <span className="w-3 h-3 rounded-full bg-amber-400/80" />
              <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
              <span className="ml-2 text-xs font-mono text-slate-300">{activeCompiler.ext}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 hidden sm:inline">Ctrl+Enter to Run</span>
              <button
                type="button"
                disabled={running}
                onClick={handleRunCode}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold shadow-sm hover:opacity-95 disabled:opacity-60 transition cursor-pointer"
              >
                {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                {pyodideLoading ? 'Loading Python...' : running ? 'Compiling...' : 'Run Code'}
              </button>
            </div>
          </div>

          <textarea
            aria-label="Code editor"
            value={currentCode}
            onChange={(e) => setCodeByLang((prev) => ({ ...prev, [language]: e.target.value }))}
            onKeyDown={handleEditorKeyDown}
            spellCheck={false}
            rows={17}
            className="w-full flex-1 bg-slate-950 text-slate-100 p-4 font-mono text-xs sm:text-[13px] leading-relaxed focus:outline-none resize-y min-h-[360px]"
          />

          {showStdin && (
            <div className="border-t border-slate-800 bg-slate-900/80 p-3 space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Standard Input (`stdin` — one value per line for input() / readLine())
              </label>
              <textarea
                rows={3}
                value={stdinText}
                onChange={(e) => setStdinText(e.target.value)}
                placeholder="Enter test input lines..."
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
          )}
        </div>

        {/* Output / Table / Live Preview Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-depth-card overflow-hidden flex flex-col min-h-[420px]">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setOutputTab('console')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  outputTab === 'console' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                Console
              </button>
              {language === 'sql' && output.rows?.length > 0 && (
                <button
                  type="button"
                  onClick={() => setOutputTab('table')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    outputTab === 'table' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  Result Table ({output.rows.length})
                </button>
              )}
              {language === 'typescript' && output.compiledJs && (
                <button
                  type="button"
                  onClick={() => setOutputTab('compiledJs')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    outputTab === 'compiledJs' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  Compiled JS
                </button>
              )}
              {language === 'html' && (
                <button
                  type="button"
                  onClick={() => setOutputTab('preview')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    outputTab === 'preview' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  Live Preview
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {output.durationMs !== null && (
                <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                  {output.durationMs}ms
                </span>
              )}
              <button
                type="button"
                onClick={() =>
                  setOutput({
                    ok: true,
                    stdout: '',
                    stderr: '',
                    columns: [],
                    rows: [],
                    compiledJs: '',
                    compilerInfo: '',
                    durationMs: null,
                  })
                }
                aria-label="Clear output"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-4 bg-white">
            {outputTab === 'preview' && language === 'html' ? (
              htmlDoc ? (
                <iframe
                  ref={iframeRef}
                  title="Skill Nova HTML Live Preview"
                  sandbox="allow-scripts"
                  srcDoc={htmlDoc}
                  className="w-full h-full min-h-[340px] rounded-xl border border-slate-200 bg-slate-50"
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-12">
                  <Globe className="w-8 h-8 mb-2 text-indigo-400" />
                  <p className="text-xs font-medium text-slate-600">
                    Click <strong>Run Code</strong> to render your live HTML, CSS &amp; JavaScript output here.
                  </p>
                </div>
              )
            ) : outputTab === 'table' && output.rows?.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 font-bold">
                    <tr>
                      {output.columns.map((col) => (
                        <th key={col} className="px-3 py-2 border-b border-slate-200">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {output.rows.map((row, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                        {output.columns.map((col) => (
                          <td key={col} className="px-3 py-2 border-b border-slate-100 font-mono text-slate-800">
                            {row[col] === null || row[col] === undefined ? 'NULL' : String(row[col])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : outputTab === 'compiledJs' ? (
              <pre className="bg-slate-900 text-indigo-100 rounded-xl p-3.5 text-xs font-mono overflow-x-auto whitespace-pre-wrap">
                {output.compiledJs}
              </pre>
            ) : (
              <div className="space-y-3 h-full">
                {output.compilerInfo && (
                  <div className="text-[11px] font-semibold text-indigo-600 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    {output.compilerInfo}
                  </div>
                )}
                {!output.stdout && !output.stderr ? (
                  <div className="h-64 flex flex-col items-center justify-center text-center text-slate-400">
                    <Terminal className="w-8 h-8 mb-2 text-slate-300" />
                    <p className="text-xs font-medium text-slate-500">
                      Click <strong>Run Code</strong> (or press Ctrl+Enter) to compile and view output here.
                    </p>
                  </div>
                ) : (
                  <>
                    {output.stdout && (
                      <pre className="bg-slate-950 text-emerald-300 rounded-xl p-3.5 text-xs font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed">
                        {output.stdout}
                      </pre>
                    )}
                    {output.stderr && (
                      <pre className="bg-rose-950 text-rose-200 rounded-xl p-3.5 text-xs font-mono overflow-x-auto whitespace-pre-wrap border border-rose-800 leading-relaxed">
                        {output.stderr}
                      </pre>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Non-Repeatable Coding Challenge Bank Grid */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4.5 h-4.5 text-indigo-600" />
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Practice Challenges (Tracks Solved &amp; Skips Repeats)
              </h2>
              <p className="text-xs text-slate-500">
                Solved challenges stay marked complete so clicking &ldquo;Next Fresh Challenge&rdquo; always jumps to an unseen problem.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {challenges.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                setActiveChallenge(ch);
                setShowChallengeSolution(false);
                setLanguage(ch.language);
                setCodeByLang((prev) => ({ ...prev, [ch.language]: ch.starterCode }));
                setOutputTab(ch.language === 'html' ? 'preview' : 'console');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`text-left p-4 rounded-xl border transition-all hover:-translate-y-0.5 cursor-pointer space-y-2 ${
                ch.solved
                  ? 'bg-emerald-50/40 border-emerald-200 hover:border-emerald-300'
                  : 'bg-slate-50/70 border-slate-200 hover:bg-white hover:shadow-md hover:border-indigo-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                  {ch.language} • {ch.difficulty}
                </span>
                {ch.solved ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Solved
                  </span>
                ) : ch.seen ? (
                  <span className="text-[11px] font-medium text-slate-400">Viewed</span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">
                    New
                  </span>
                )}
              </div>
              <div className="font-display font-bold text-sm text-slate-900">{ch.title}</div>
              <div className="text-xs text-slate-500 line-clamp-2">{ch.prompt}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
