// Built-in interactive multi-module skill courses (Web, Backend, CS & DevOps tracks)

export const WEB_SYS_COURSES = [
  {
    id: 'course-js',
    skill: 'JavaScript',
    category: 'Core Languages',
    level: 'Beginner → Advanced',
    estimatedMinutes: 60,
    tagline: 'Master modern ES6+, strict equality, closures, event loop microtasks, and async concurrency.',
    modules: [
      {
        id: 'js-m1',
        title: 'Module 1: Strict Equality, Scope & Immutability',
        durationMinutes: 18,
        summary: 'Eliminate coercion surprises and write predictable modern ES modules.',
        concepts: [
          'Always use `===` and `!==` — `==` coerces types (`0 == ""` is true!).',
          'Use `const` by default, `let` only when reassigning; never `var` (function-scoped hoisting trap).',
          'Spread syntax (`{ ...obj, updated: true }`) preserves immutability cleanly.',
        ],
        codeTitle: 'Immutable Array & Object Updates',
        codeSnippet: `const nextSkills = skills.map((s) =>
  s.name === 'SQL' ? { ...s, score: 85 } : s
);`,
        doTip: 'Use optional chaining (`user?.profile?.name ?? "Student"`) for safe nested property access.',
        avoidTip: 'Avoid `==` comparisons and `var` declarations in modern codebases.',
        labPrompt: 'Remove an item with `id === "t2"` immutably from `tasks` array.',
        labSolution: `const remaining = tasks.filter((t) => t.id !== 't2');`,
        checkpoint: {
          question: 'How does `===` differ from `==` in JavaScript?',
          options: [
            'They are identical',
            '`===` checks value AND type without implicit coercion, while `==` coerces types',
            '`==` is ES6 only',
            '`===` only compares numbers',
          ],
          correctIndex: 1,
          explanation: 'Strict equality avoids subtle type coercion bugs.',
        },
      },
      {
        id: 'js-m2',
        title: 'Module 2: Closures & Modern Array Transforms',
        durationMinutes: 20,
        summary: 'Understand lexical closures and expressive `.map`, `.filter`, `.reduce` pipelines.',
        concepts: [
          'A closure remembers variables from its outer lexical scope even after the outer function returns.',
          'Prefer declarative `.filter().map()` over mutating external arrays inside `.forEach()`.',
          'Use `new Map()` or `new Set()` for O(1) dynamic key lookups.',
        ],
        codeTitle: 'Clean Closure & Transform Pipeline',
        codeSnippet: `const createCounter = (start = 0) => {
  let count = start;
  return () => ++count;
};
const totalHours = tasks.filter((t) => !t.completed).reduce((sum, t) => sum + t.hours, 0);`,
        doTip: 'Use `Set` when deduplicating arrays: `Array.from(new Set(items))`.',
        avoidTip: 'Don’t mutate loop items inside `.map()` — return fresh values.',
        labPrompt: 'Compute the sum of `score` for items where `verified === true` using `.filter` and `.reduce`.',
        labSolution: `const total = skills.filter((s) => s.verified).reduce((acc, s) => acc + s.score, 0);`,
        checkpoint: {
          question: 'What is a JavaScript closure?',
          options: [
            'A syntax error when missing a brace',
            'A function bundled with references to its surrounding lexical scope variables',
            'A way to shut down Node.js',
            'An HTML dialog tag',
          ],
          correctIndex: 1,
          explanation: 'Inner functions retain access to outer lexical variables.',
        },
      },
      {
        id: 'js-m3',
        title: 'Module 3: Event Loop Microtasks & `Promise.allSettled`',
        durationMinutes: 22,
        summary: 'Master async/await execution order and parallel API concurrency.',
        concepts: [
          'After synchronous call stack finishes, ALL microtasks (`Promise.then`, `await` continuations) drain BEFORE the next macrotask (`setTimeout`).',
          'Run independent async calls concurrently with `Promise.all` or `Promise.allSettled` instead of sequential `await` loops.',
          'Always catch rejected promises cleanly with `try/catch`.',
        ],
        codeTitle: 'Concurrent Independent Fetches',
        codeSnippet: `const [resumeRes, quizRes] = await Promise.all([
  fetch('/api/resume'),
  fetch('/api/quizzes/history')
]);`,
        doTip: 'Use `Promise.allSettled` when partial failures shouldn’t discard successful peer requests.',
        avoidTip: 'Avoid `for (const id of ids) { await fetch(id); }` when requests can run concurrently.',
        labPrompt: 'Predict log order: `console.log(1); setTimeout(() => console.log(2), 0); Promise.resolve().then(() => console.log(3)); console.log(4);`',
        labSolution: '1, 4, 3, 2 (sync logs 1 & 4 → microtask 3 → macrotask 2).',
        checkpoint: {
          question: 'In the JS Event Loop, which runs immediately after the synchronous stack clears?',
          options: ['setTimeout(fn, 0)', 'Resolved Promise.then (microtask)', 'Next user click', 'setInterval'],
          correctIndex: 1,
          explanation: 'Microtasks drain completely before the next macrotask runs.',
        },
      },
    ],
  },
  {
    id: 'course-react',
    skill: 'React',
    category: 'Frontend & UI',
    level: 'Beginner → Advanced',
    estimatedMinutes: 60,
    tagline: 'Build composable React UIs with immutable state, stable keys, clean hooks, and race-safe fetches.',
    modules: [
      {
        id: 'rc-m1',
        title: 'Module 1: Components, Props & Stable List Keys',
        durationMinutes: 18,
        summary: 'Keep React reconciliation fast and bug-free across dynamic lists.',
        concepts: [
          'Break large UIs into focused, single-purpose components receiving clean props.',
          'Always give `.map()` items a unique, stable `key` (database ID, slug) — never array index if items reorder or delete.',
          'Keep render functions pure with zero side effects during render.',
        ],
        codeTitle: 'Stable Keys in Filtered Lists',
        codeSnippet: `{tasks.map((task) => (
  <TaskRow key={task.id} task={task} onToggle={handleToggle} />
))}`,
        doTip: 'Lift shared state to the lowest common parent or dedicated Context when multiple pages read it.',
        avoidTip: 'Never use `key={Math.random()}` — it forces React to unmount/remount every render.',
        labPrompt: 'Why do checkboxes in a reorderable list break when `key={index}` is used?',
        labSolution: 'React ties DOM/local state to index `0, 1, 2` instead of the item ID, scrambling input state when items shift.',
        checkpoint: {
          question: 'Why must `.map()` elements in React have stable unique `key` props?',
          options: [
            'Keys style the CSS border',
            'Keys let React track which specific instances moved, updated, or unmounted across renders',
            'Keys persist state to MongoDB',
            'JSX bans arrays without numeric keys',
          ],
          correctIndex: 1,
          explanation: 'Stable keys preserve identity during reconciliation.',
        },
      },
      {
        id: 'rc-m2',
        title: 'Module 2: Immutable State & Controlled Forms',
        durationMinutes: 20,
        summary: 'Trigger reliable re-renders without mutating objects or arrays in place.',
        concepts: [
          'React compares state updates by reference (`Object.is`) — mutating `arr.push()` keeps the same reference and skips re-render!',
          'Use functional updates `setItems(prev => [...prev, item])` when new state depends on previous state.',
          'Controlled inputs (`value` + `onChange`) keep form validation and submit state predictable.',
        ],
        codeTitle: 'Immutable Update Pattern',
        codeSnippet: `const addSkill = (skill) => {
  setSkills((prev) => [...prev, skill]);
};`,
        doTip: 'Derive computed totals (`const completed = tasks.filter(t => t.done).length`) during render instead of storing duplicate state.',
        avoidTip: 'Never call `items.sort()` directly on state arrays — `sort()` mutates in place; use `[...items].sort()`.',
        labPrompt: 'Update `proficiency` of skill `"SQL"` in a React `skills` state array immutably.',
        labSolution: `setSkills((prev) => prev.map((s) => (s.name === 'SQL' ? { ...s, proficiency: 85 } : s)));`,
        checkpoint: {
          question: 'What happens if you run `items.push(x); setItems(items);` in React?',
          options: [
            'React sees the exact same array reference (`Object.is`) and may skip re-rendering',
            'React clones the array automatically',
            'JavaScript throws a SyntaxError',
            'It doubles the array',
          ],
          correctIndex: 0,
          explanation: 'Always pass a new array/object reference to trigger updates cleanly.',
        },
      },
      {
        id: 'rc-m3',
        title: 'Module 3: Race-Safe `useEffect` Fetches & Cleanup',
        durationMinutes: 22,
        summary: 'Cancel stale requests cleanly when filters change rapidly or components unmount.',
        concepts: [
          'Network responses can arrive out of order when users type or switch tabs quickly.',
          'Return a cleanup function in `useEffect` setting `ignore = true` or aborting via `AbortController`.',
          'Always show clear Loading, Empty, and Error UI states.',
        ],
        codeTitle: 'AbortController Effect Cleanup',
        codeSnippet: `useEffect(() => {
  const controller = new AbortController();
  fetch(\`/api/careers/\${id}\`, { signal: controller.signal })
    .then((r) => r.json())
    .then((d) => setCareer(d.career))
    .catch((e) => { if (e.name !== 'AbortError') setErr(e.message); });
  return () => controller.abort();
}, [id]);`,
        doTip: 'Keep dependency arrays truthful — missing dependencies cause stale closures.',
        avoidTip: 'Don’t use `useEffect` to sync derived values you can simply compute directly during render.',
        labPrompt: 'How does returning a cleanup function from `useEffect` prevent stale data overwrites?',
        labSolution: 'It aborts or ignores any slow earlier request when dependencies change or the component unmounts.',
        checkpoint: {
          question: 'What bug does `useEffect` cleanup with `AbortController` or an `ignore` flag solve?',
          options: [
            'Clears browser cookies',
            'Prevents stale out-of-order responses from overwriting newer state and avoids leaks on unmount',
            'Compresses CSS',
            'Disables routing',
          ],
          correctIndex: 1,
          explanation: 'Cleanup cancels or discards superseded async results.',
        },
      },
    ],
  },
  {
    id: 'course-htmlcss',
    skill: 'HTML & CSS',
    category: 'Frontend & UI',
    level: 'Beginner → Intermediate',
    estimatedMinutes: 45,
    tagline: 'Build responsive Flexbox/Grid SaaS layouts with semantic accessible HTML and Tailwind.',
    modules: [
      {
        id: 'hc-m1',
        title: 'Module 1: Semantic HTML & Keyboard Accessibility',
        durationMinutes: 15,
        summary: 'Make interfaces usable for keyboard users, screen readers, and assistive tech.',
        concepts: [
          'Use `<button type="button">` for actions, `<a href>` for navigation, `<nav>`, `<main>`, `<header>`, and `<label>`.',
          'Clickable `<div>` tags miss keyboard focus (`Tab`), `Enter/Space` handling, and ARIA roles.',
          'Always ensure visible focus rings (`focus-visible:ring-2`) and >=4.5:1 text contrast.',
        ],
        codeTitle: 'Accessible Icon Button Pattern',
        codeSnippet: `<button type="button" aria-label="Close menu" onClick={onClose}
  className="p-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
  <X className="w-5 h-5" />
</button>`,
        doTip: 'Pair every `<input>` with a `<label>` or `aria-label`.',
        avoidTip: 'Never remove `:focus` outlines without replacing them with a clear focus ring.',
        labPrompt: 'Convert `<div onClick={save}>Save</div>` into proper accessible HTML.',
        labSolution: `<button type="button" onClick={save}>Save</button>`,
        checkpoint: {
          question: 'Why is `<button type="button">` better than `<div onClick={...}>`?',
          options: [
            'Divs ignore clicks in React',
            'Native buttons give keyboard focus, Enter/Space activation, and screen-reader semantics out of the box',
            'Buttons use GPU shaders',
            'Divs ignore hover styles',
          ],
          correctIndex: 1,
          explanation: 'Native semantic elements deliver built-in accessibility.',
        },
      },
      {
        id: 'hc-m2',
        title: 'Module 2: Responsive CSS Grid vs Flexbox',
        durationMinutes: 15,
        summary: 'Craft adaptive desktop, tablet, and mobile layouts effortlessly.',
        concepts: [
          'Flexbox shines for 1D toolbars, nav bars, and aligned button groups (`flex items-center justify-between`).',
          'CSS Grid excels at 2D card matrices and responsive page shells (`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4`).',
          'Always set `min-w-0` on flex/grid children containing truncated text or responsive charts.',
        ],
        codeTitle: 'Responsive SaaS KPI Card Grid',
        codeSnippet: `<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
  {cards.map((c) => <StatCard key={c.id} {...c} />)}
</div>`,
        doTip: 'Design mobile-first (`grid-cols-1`), then layer `sm:`, `md:`, `lg:` breakpoints upward.',
        avoidTip: 'Avoid fixed pixel widths like `w-[900px]` which cause horizontal scrollbars on phones.',
        labPrompt: 'What CSS class prevents a flex child from overflowing its parent container when holding long text?',
        labSolution: '`min-w-0` (alongside `truncate` or `overflow-hidden` on the text element).',
        checkpoint: {
          question: 'Which layout system handles two-dimensional rows AND columns simultaneously?',
          options: ['CSS Grid', 'CSS Float', 'Inline block', 'Z-Index'],
          correctIndex: 0,
          explanation: 'CSS Grid natively manages 2D row and column tracks.',
        },
      },
      {
        id: 'hc-m3',
        title: 'Module 3: Accessible Typography (`rem`) & Visual Hierarchy',
        durationMinutes: 15,
        summary: 'Design readable spacing, borders, and dark-on-light contrast.',
        concepts: [
          'Use `rem` font sizes so layouts respect user browser font-size accessibility settings.',
          'Establish hierarchy via spacing, font weight, and subtle surface shifts (`slate-50` canvas + `white` cards).',
          'Keep form labels clear and line length under ~70 characters for comfortable reading.',
        ],
        codeTitle: 'Clean Card Surface Tokens',
        codeSnippet: `<section className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
  <h2 className="text-base font-bold text-slate-900">Section Title</h2>
  <p className="text-sm text-slate-600 leading-relaxed">Readable copy.</p>
</section>`,
        doTip: 'Test every page at `390px` mobile width to catch cramped badges or clipping.',
        avoidTip: 'Avoid tiny low-contrast light-gray text (`text-slate-300`) for important copy.',
        labPrompt: 'Why prefer `rem` over `px` for body text?',
        labSolution: '`rem` scales proportionally if a user enlarges their default browser font size for readability.',
        checkpoint: {
          question: 'Why does `rem` improve accessibility for typography?',
          options: [
            'It scales relative to the user’s browser root font-size preference',
            'It renders only in Chrome',
            'It disables Flexbox',
            'It hides scrollbars',
          ],
          correctIndex: 0,
          explanation: '`rem` honors user-configured root browser zoom/font sizes.',
        },
      },
    ],
  },
  {
    id: 'course-ts',
    skill: 'TypeScript',
    category: 'Core Languages',
    level: 'Intermediate',
    estimatedMinutes: 50,
    tagline: 'Catch API & UI mismatches at compile time using strict types, narrowing, and generics.',
    modules: [
      {
        id: 'ts-m1',
        title: 'Module 1: `unknown` vs `any` & Safe Type Narrowing',
        durationMinutes: 17,
        summary: 'Eliminate silent runtime crashes from unvalidated external JSON.',
        concepts: [
          '`any` disables TypeScript checking completely; `unknown` forces explicit type checking before access.',
          'Narrow types cleanly with `typeof`, `Array.isArray`, `in`, and custom type guards (`val is User`).',
          'Enable `"strict": true` in `tsconfig.json` on every new project.',
        ],
        codeTitle: 'Type Guard on `unknown` Payload',
        codeSnippet: `function parseError(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return 'Unexpected error';
}`,
        doTip: 'Type `catch (err: unknown)` and narrow before reading `.message`.',
        avoidTip: 'Don’t sprinkle `as any` to silence compiler warnings — fix the contract instead.',
        labPrompt: 'Write a type guard `isSkill(x: unknown): x is { name: string; score: number }`.',
        labSolution: `function isSkill(x: unknown): x is { name: string; score: number } {
  return typeof x === 'object' && x !== null && 'name' in x && typeof (x as { name: unknown }).name === 'string';
}`,
        checkpoint: {
          question: 'Why is `unknown` safer than `any` for external API data?',
          options: [
            '`unknown` compiles faster',
            '`unknown` forces narrowing/validation before reading properties, while `any` turns off type checking',
            '`unknown` validates JSON automatically',
            '`any` blocks arrays',
          ],
          correctIndex: 1,
          explanation: '`unknown` requires proof of shape before property access.',
        },
      },
      {
        id: 'ts-m2',
        title: 'Module 2: Discriminated Unions & Exhaustive Checks',
        durationMinutes: 17,
        summary: 'Model loading, error, and success states so impossible UI states cannot compile.',
        concepts: [
          'Use a shared literal tag (`status: "loading" | "error" | "ready"`) across union variants.',
          'TypeScript narrows exact available fields automatically inside `switch (state.status)`.',
          'Use `never` in the default branch for compile-time exhaustiveness.',
        ],
        codeTitle: 'UI Async Discriminated Union',
        codeSnippet: `type LoadState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };`,
        doTip: 'Prefer discriminated unions over `{ loading: boolean; error?: string; data?: T }`.',
        avoidTip: 'Avoid letting `{ loading: true, error: "failed" }` represent an impossible state.',
        labPrompt: 'Model a QuizAnswer union that is either `{ answered: false }` or `{ answered: true; choiceIndex: number }`.',
        labSolution: `type QuizAnswer = { answered: false } | { answered: true; choiceIndex: number };`,
        checkpoint: {
          question: 'What do TypeScript discriminated unions enable in `if` / `switch` blocks?',
          options: [
            'Exhaustive narrowing with exact property autocomplete per branch',
            'Automatic SQL migrations',
            'XML conversion',
            'Deleting interfaces',
          ],
          correctIndex: 0,
          explanation: 'Checking the shared literal property narrows every union member cleanly.',
        },
      },
      {
        id: 'ts-m3',
        title: 'Module 3: Generics & Utility Types (`Pick`, `Omit`, `Partial`)',
        durationMinutes: 16,
        summary: 'Share reusable typed contracts without duplicating interfaces.',
        concepts: [
          '`Partial<User>` makes fields optional for `PATCH` updates; `Omit<User, "passwordHash">` strips secrets for public DTOs.',
          '`Pick<User, "id" | "name">` creates focused summary types.',
          'Generics `<T>` keep API wrappers (`apiRequest<DashboardData>(...)`) end-to-end typed.',
        ],
        codeTitle: 'Clean DTO Derivations',
        codeSnippet: `interface User { id: string; name: string; email: string; passwordHash: string; }
type PublicUser = Omit<User, 'passwordHash'>;
type ProfilePatch = Partial<Pick<User, 'name' | 'email'>>;`,
        doTip: 'Derive create/update/public types from one canonical entity interface.',
        avoidTip: 'Don’t copy-paste 4 slightly different User interfaces that drift out of sync.',
        labPrompt: 'What does `Omit<User, "passwordHash">` produce?',
        labSolution: 'An object type identical to `User` with `passwordHash` removed.',
        checkpoint: {
          question: 'What does `Pick<User, "id" | "email">` produce?',
          options: [
            'A runtime validator',
            'A type containing only the `id` and `email` properties from `User`',
            'A string array',
            'A union of strings only',
          ],
          correctIndex: 1,
          explanation: '`Pick` constructs a new object subtype with only selected keys.',
        },
      },
    ],
  },
  {
    id: 'course-node',
    skill: 'Node.js & Express',
    category: 'Backend & APIs',
    level: 'Beginner → Advanced',
    estimatedMinutes: 55,
    tagline: 'Build structured Express APIs, middleware pipelines, error handlers, and non-blocking I/O.',
    modules: [
      {
        id: 'nd-m1',
        title: 'Module 1: Express Middleware Pipeline & `next()`',
        durationMinutes: 18,
        summary: 'Control request flow cleanly across auth, logging, and route handlers.',
        concepts: [
          'Every middleware receives `(req, res, next)` and MUST either send a response OR call `next()` — otherwise requests hang forever.',
          'Split routes cleanly into Routers (`app.use("/api/auth", authRoutes)`).',
          'Validate inputs early and return clean `400` JSON payloads before hitting the database.',
        ],
        codeTitle: 'Auth Guard Middleware',
        codeSnippet: `export function requireAuth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Sign in required' });
  req.user = verifyToken(token);
  return next();
}`,
        doTip: 'Always `return res.status(...).json(...)` so code below cannot accidentally run after responding.',
        avoidTip: 'Never forget `next()` in pass-through middleware.',
        labPrompt: 'What happens if a middleware logs `req.url` and neither calls `res.json()` nor `next()`?',
        labSolution: 'The client request hangs indefinitely until the HTTP server times out.',
        checkpoint: {
          question: 'In Express middleware, what happens if you neither respond nor call `next()`?',
          options: [
            'Express returns 200 OK',
            'The request hangs until client/server timeout',
            'Express redirects to /',
            'Node exits',
          ],
          correctIndex: 1,
          explanation: 'Middleware must terminate the response or invoke `next()`.',
        },
      },
      {
        id: 'nd-m2',
        title: 'Module 2: Centralized 4-Arg Error Handling',
        durationMinutes: 18,
        summary: 'Never leak raw stack traces to clients while logging errors cleanly.',
        concepts: [
          'Express recognizes error-handling middleware ONLY when it accepts 4 parameters `(err, req, res, next)`.',
          'Forward async route errors via `try { ... } catch (err) { return next(err); }`.',
          'Use custom `err.statusCode` for clean `400/401/403/404` responses.',
        ],
        codeTitle: 'Global Express Error Middleware',
        codeSnippet: `app.use((err, _req, res, _next) => {
  console.error('[API Error]', err);
  res.status(err.statusCode || 500).json({ error: err.message || 'Server error' });
});`,
        doTip: 'Add a catch-all `/api/*` 404 handler BEFORE the error middleware so missing endpoints return JSON, not HTML.',
        avoidTip: 'Don’t leave unhandled promise rejections inside Express 4 routes without `try/catch`.',
        labPrompt: 'Why must Express error middleware declare `(err, req, res, next)` with all 4 parameters?',
        labSolution: 'Express checks `fn.length === 4` to identify error handlers vs normal 3-arg middleware.',
        checkpoint: {
          question: 'Why must Express error middleware declare 4 parameters `(err, req, res, next)`?',
          options: [
            'JS requires 4 args',
            'Express checks `fn.length === 4` to distinguish error handlers from regular middleware',
            'The 4th arg is MongoDB',
            'Enables gzip automatically',
          ],
          correctIndex: 1,
          explanation: 'Function arity tells Express how to route `next(err)`.',
        },
      },
      {
        id: 'nd-m3',
        title: 'Module 3: Event Loop Safety & Non-Blocking I/O',
        durationMinutes: 19,
        summary: 'Keep Node.js responsive across thousands of concurrent users.',
        concepts: [
          'Node executes JS on one main event loop thread while offloading async I/O (fs, network, DB) to libuv.',
          'Avoid `*Sync()` file methods (`fs.readFileSync`) inside live HTTP request handlers.',
          'Offload heavy CPU work (video encoding, huge crypto/PDF compression) to Worker Threads or background queues.',
        ],
        codeTitle: 'Async File & Atomic Persistence',
        codeSnippet: `import fs from 'node:fs/promises';
const raw = await fs.readFile(filePath, 'utf8');`,
        doTip: 'Serialize concurrent file writes through a promise queue + temp-file rename for crash safety.',
        avoidTip: 'Never run `scryptSync` with huge cost or `while(true)` CPU loops inside hot routes.',
        labPrompt: 'Why does running a 5-second synchronous calculation inside a `/report` Express route break `/health` too?',
        labSolution: 'Blocking the single main JS event loop pauses all concurrent request handling on that Node process.',
        checkpoint: {
          question: 'Why keep long synchronous CPU loops off Node.js’s main thread?',
          options: [
            'Blocking the single event loop stalls all other concurrent incoming requests',
            'Node deletes env vars',
            'Express lacks arithmetic',
            'Corrupts MongoDB',
          ],
          correctIndex: 0,
          explanation: 'One blocked event loop freezes the entire process for every user.',
        },
      },
    ],
  },
  {
    id: 'course-rest',
    skill: 'REST APIs',
    category: 'Backend & APIs',
    level: 'Beginner → Advanced',
    estimatedMinutes: 45,
    tagline: 'Design clean HTTP semantics, idempotent operations, status codes, and cursor pagination.',
    modules: [
      {
        id: 'api-m1',
        title: 'Module 1: Resource Modeling & Status Codes (401 vs 403)',
        durationMinutes: 15,
        summary: 'Communicate clear, standard API outcomes clients can rely on.',
        concepts: [
          'Use plural noun endpoints (`/api/roadmaps`, `/api/quizzes`) with HTTP verbs (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`).',
          '`400` = invalid client input; `401` = missing/invalid auth; `403` = logged in but forbidden; `404` = not found; `409` = conflict (duplicate email).',
          'Return consistent JSON error shapes `{ error: "..." }`.',
        ],
        codeTitle: 'Clear Auth vs Authorization Statuses',
        codeSnippet: `if (!user) return res.status(401).json({ error: 'Authentication required' });
if (doc.userId !== user.id) return res.status(403).json({ error: 'Access forbidden' });`,
        doTip: 'Use `201 Created` when creating new records via `POST`.',
        avoidTip: 'Never return `200 OK` with `{ ok: false, error: "..." }` — HTTP clients rely on status codes.',
        labPrompt: 'Which status code fits when an authenticated student tries to edit another student’s roadmap?',
        labSolution: '`403 Forbidden` (caller is authenticated, not authorized for that resource).',
        checkpoint: {
          question: 'Which HTTP status applies when an authenticated user lacks permission for a resource?',
          options: ['401 Unauthorized', '403 Forbidden', '404 Not Found', '500 Server Error'],
          correctIndex: 1,
          explanation: '401 = unauthenticated; 403 = authenticated without permission.',
        },
      },
      {
        id: 'api-m2',
        title: 'Module 2: Idempotency & Safe Retries',
        durationMinutes: 15,
        summary: 'Prevent duplicate writes when mobile networks retry requests.',
        concepts: [
          '`GET`, `PUT`, and `DELETE` are idempotent by HTTP spec; `POST` is typically non-idempotent.',
          'For critical `POST` actions (payments, submissions), accept an `Idempotency-Key` header or one-time session flag.',
          'Mark quiz sessions `submitted: true` server-side to block double-submit bugs.',
        ],
        codeTitle: 'One-Time Quiz Submission Guard',
        codeSnippet: `if (session.submitted) {
  return res.status(400).json({ error: 'Quiz already graded.' });
}`,
        doTip: 'Use `PATCH` for partial field updates (e.g. toggling `{ completed: true }`).',
        avoidTip: 'Don’t mutate database state inside `GET` requests — `GET` must be safe & read-only.',
        labPrompt: 'Which HTTP methods are idempotent by specification?',
        labSolution: '`GET`, `PUT`, and `DELETE` (repeating them yields the same final resource state).',
        checkpoint: {
          question: 'Which HTTP methods are idempotent by specification?',
          options: ['POST and PATCH', 'GET, PUT, and DELETE', 'POST only', 'OPTIONS only'],
          correctIndex: 1,
          explanation: 'GET, PUT, and DELETE leave identical resource state across retries.',
        },
      },
      {
        id: 'api-m3',
        title: 'Module 3: Cursor Pagination & Rate Limiting',
        durationMinutes: 15,
        summary: 'Keep list endpoints fast and abuse-resistant at scale.',
        concepts: [
          '`OFFSET` slows down on deep pages and drifts when items insert; Cursor/Keyset pagination stays O(log N).',
          'Enforce sane request body limits (`express.json({ limit: "2mb" })`) and upload caps.',
          'Document contracts cleanly with OpenAPI / clear examples.',
        ],
        codeTitle: 'Keyset Cursor Query',
        codeSnippet: `SELECT id, title, created_at
FROM attempts
WHERE user_id = $1 AND created_at < $2
ORDER BY created_at DESC
LIMIT 20;`,
        doTip: 'Always enforce a max `limit` cap on list queries (`Math.min(100, req.query.limit)`).',
        avoidTip: 'Never allow unbounded `SELECT *` returning millions of rows to one endpoint.',
        labPrompt: 'Why does cursor pagination beat `OFFSET 50000` on active feeds?',
        labSolution: 'Cursor seek jumps straight via index (`O(log N)`) and avoids skipped/duplicate items during inserts.',
        checkpoint: {
          question: 'Why is cursor pagination preferred over `OFFSET/LIMIT` on large live feeds?',
          options: [
            'OFFSET degrades on deep pages and drifts on concurrent inserts, whereas cursor seek stays fast and stable',
            'OFFSET cannot return JSON',
            'Cursor pagination needs no indexes',
            'LIMIT only works in Mongo',
          ],
          correctIndex: 0,
          explanation: 'Keyset seeks use indexes cleanly without scanning discarded rows.',
        },
      },
    ],
  },
  {
    id: 'course-mongo',
    skill: 'MongoDB',
    category: 'Databases & Data',
    level: 'Beginner → Advanced',
    estimatedMinutes: 50,
    tagline: 'Model embedded vs referenced documents, compound indexes, and fast aggregation pipelines.',
    modules: [
      {
        id: 'mg-m1',
        title: 'Module 1: Embedding vs Referencing Documents',
        durationMinutes: 16,
        summary: 'Design MongoDB schemas around how your application actually reads and writes data.',
        concepts: [
          'Embed bounded one-to-few subdocuments read together with the parent (e.g., skills inside a user resume).',
          'Reference separate collections for unbounded logs, quiz attempts, or many-to-many entities to avoid the 16MB doc cap.',
          'Keep unique indexes on lookup fields like `{ email: 1 }`.',
        ],
        codeTitle: 'Clean Upsert Document Pattern',
        codeSnippet: `await db.collection('resumes').updateOne(
  { userId },
  { $set: { skills, updatedAt: new Date() } },
  { upsert: true }
);`,
        doTip: 'Model schema for your most frequent read paths first.',
        avoidTip: 'Never push unbounded millions of click logs into an array inside a single user document.',
        labPrompt: 'Should `skills` inside a resume be embedded or referenced, and why about `quiz_attempts`?',
        labSolution: 'Embed `skills` (bounded ~10–30 items read together with resume); store `quiz_attempts` in their own indexed collection since attempts grow unboundedly.',
        checkpoint: {
          question: 'When is embedding sub-documents preferable to referencing in MongoDB?',
          options: [
            'For unbounded millions of logs',
            'For bounded one-to-few data frequently read and updated together with the parent',
            'For SQL foreign keys',
            'Never',
          ],
          correctIndex: 1,
          explanation: 'Bounded co-accessed data benefits from single-document atomic reads/updates.',
        },
      },
      {
        id: 'mg-m2',
        title: 'Module 2: Compound Indexes & ESR Rule',
        durationMinutes: 17,
        summary: 'Make queries millisecond-fast using Equality → Sort → Range index ordering.',
        concepts: [
          'Compound index `{ status: 1, createdAt: -1 }` serves queries filtering `status` AND sorting `createdAt` without in-memory sorting.',
          'Leftmost prefix rule: queries must include the leading index field (`status`) to use the compound index.',
          'Verify index usage with `.explain("executionStats")` — watch out for `COLLSCAN`.',
        ],
        codeTitle: 'ESR Compound Index',
        codeSnippet: `await db.collection('quiz_attempts').createIndex({ userId: 1, createdAt: -1 });
// Fast query: find({ userId }).sort({ createdAt: -1 }).limit(10)`,
        doTip: 'Index foreign keys (`userId`) on every user-owned collection.',
        avoidTip: 'Avoid creating 15 unused indexes — every extra index slows down writes.',
        labPrompt: 'Design the optimal index for `find({ userId, careerId }).sort({ createdAt: -1 })`.',
        labSolution: `{ userId: 1, careerId: 1, createdAt: -1 }`,
        checkpoint: {
          question: 'With compound index `{ status: 1, createdAt: -1 }`, which query uses the index efficiently?',
          options: [
            '`{ createdAt: { $gte: date } }` alone',
            '`{ status: "active", createdAt: { $gte: date } }`',
            'Case-insensitive unanchored regex',
            'Collection scan',
          ],
          correctIndex: 1,
          explanation: 'Queries starting with the leftmost Equality field (`status`) leverage the index.',
        },
      },
      {
        id: 'mg-m3',
        title: 'Module 3: Fast Aggregation Pipelines (`$match` First)',
        durationMinutes: 17,
        summary: 'Filter early and aggregate cleanly in MongoDB pipelines.',
        concepts: [
          'Always place `$match` as early as possible in an aggregation pipeline so indexes prune documents before `$group` or `$unwind`.',
          'Use `$project` early if documents carry large fields not needed by later stages.',
          'Keep `$lookup` joins selective and indexed.',
        ],
        codeTitle: 'Index-Backed Aggregation Pipeline',
        codeSnippet: `db.quiz_attempts.aggregate([
  { $match: { userId: 'u123' } },
  { $group: { _id: '$careerId', avgScore: { $avg: '$scorePercent' }, count: { $sum: 1 } } }
]);`,
        doTip: 'Filter by `userId` in Stage 1 (`$match`) so aggregation touches only one student’s rows.',
        avoidTip: 'Never run `$unwind` across the whole collection before filtering with `$match`.',
        labPrompt: 'Why put `$match` before `$group` in MongoDB aggregations?',
        labSolution: '`$match` uses collection indexes and shrinks the document stream before expensive grouping runs.',
        checkpoint: {
          question: 'What does placing `$match` as the first stage of a MongoDB aggregation achieve?',
          options: [
            'Converts to CSV',
            'Filters early and leverages collection indexes before `$group`/`$unwind`',
            'Deletes unmatched rows',
            'Disables sorting',
          ],
          correctIndex: 1,
          explanation: 'Early `$match` cuts pipeline work and enables index scans.',
        },
      },
    ],
  },
  {
    id: 'course-postgres',
    skill: 'PostgreSQL',
    category: 'Databases & Data',
    level: 'Intermediate',
    estimatedMinutes: 50,
    tagline: 'Model ACID transactions, constraints, B-tree indexes, and JSONB cleanly in PostgreSQL.',
    modules: [
      {
        id: 'pg-m1',
        title: 'Module 1: Relational Constraints & Foreign Keys',
        durationMinutes: 16,
        summary: 'Enforce data integrity directly in the schema.',
        concepts: [
          'Use `PRIMARY KEY`, `NOT NULL`, `UNIQUE`, `CHECK`, and `FOREIGN KEY ... ON DELETE CASCADE` constraints.',
          'Normalized schemas avoid duplicate update anomalies.',
          'Use `TIMESTAMPTZ` (timestamp with time zone) for all UTC timestamps.',
        ],
        codeTitle: 'Clean PostgreSQL Table Schema',
        codeSnippet: `CREATE TABLE roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  career_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, career_id)
);`,
        doTip: 'Use `NUMERIC(10,2)` for money/prices — never floating-point `FLOAT` (rounding errors!).',
        avoidTip: 'Avoid storing comma-separated IDs inside one text column — use a join table or JSONB.',
        labPrompt: 'Add a constraint guaranteeing `proficiency_score` stays between `0` and `100`.',
        labSolution: `CHECK (proficiency_score >= 0 AND proficiency_score <= 100)`,
        checkpoint: {
          question: 'Which PostgreSQL type should store monetary values accurately without binary float rounding bugs?',
          options: ['REAL', 'NUMERIC / DECIMAL', 'TEXT', 'BOOLEAN'],
          correctIndex: 1,
          explanation: 'Exact decimal arithmetic (`NUMERIC`) prevents float cents drift.',
        },
      },
      {
        id: 'pg-m2',
        title: 'Module 2: ACID Transactions & Row Locking (`FOR UPDATE`)',
        durationMinutes: 17,
        summary: 'Prevent race conditions and double-bookings under concurrent load.',
        concepts: [
          'Wrap multi-step updates (e.g. debit balance + insert ledger row) inside `BEGIN ... COMMIT` so partial failures `ROLLBACK`.',
          'Use `SELECT ... FOR UPDATE` or conditional `UPDATE ... WHERE stock > 0` to stop concurrent race conditions.',
          'Use `INSERT ... ON CONFLICT DO UPDATE` for clean idempotent upserts.',
        ],
        codeTitle: 'Concurrency-Safe Atomic Update',
        codeSnippet: `BEGIN;
UPDATE seats SET booked_by = $1 WHERE id = $2 AND booked_by IS NULL RETURNING id;
COMMIT;`,
        doTip: 'Keep transactions short — never call slow external HTTP APIs while holding a DB transaction open.',
        avoidTip: 'Never read `stock = 1` in JS, check `if (stock > 0)`, and update separately without locking or conditional WHERE.',
        labPrompt: 'How do you upsert a user skill row keyed by `(user_id, skill_name)` in PostgreSQL?',
        labSolution: `INSERT INTO user_skills (user_id, skill_name, score) VALUES ($1, $2, $3) ON CONFLICT (user_id, skill_name) DO UPDATE SET score = EXCLUDED.score;`,
        checkpoint: {
          question: 'Why avoid calling external payment/email HTTP APIs while holding a SQL row lock open?',
          options: [
            'Slow external calls stall other waiting database transactions and exhaust connection pools',
            'PostgreSQL forbids HTTP',
            'SQL locks delete indexes',
            'Row locks disable TLS',
          ],
          correctIndex: 0,
          explanation: 'Hold DB transactions strictly for fast local reads/writes.',
        },
      },
      {
        id: 'pg-m3',
        title: 'Module 3: Query Plans (`EXPLAIN ANALYZE`) & Indexes',
        durationMinutes: 17,
        summary: 'Diagnose slow queries using execution plans.',
        concepts: [
          '`EXPLAIN ANALYZE` shows real row estimates vs actual execution time (`Seq Scan` vs `Index Scan`).',
          'Index foreign key columns (`user_id`) and frequent filter/sort pairs.',
          'Use GIN indexes on `JSONB` or full-text search columns.',
        ],
        codeTitle: 'Inspecting Query Plan',
        codeSnippet: `EXPLAIN ANALYZE
SELECT * FROM quiz_attempts
WHERE user_id = 'u1'
ORDER BY created_at DESC LIMIT 10;`,
        doTip: 'Add `CREATE INDEX CONCURRENTLY` in production so index creation doesn’t lock writes.',
        avoidTip: 'Don’t apply `LOWER(email)` in WHERE without a matching expression index.',
        labPrompt: 'What scan type in `EXPLAIN ANALYZE` signals a missing index on a 10-million-row lookup?',
        labSolution: '`Seq Scan` (Sequential Scan) reading the entire table instead of `Index Scan`.',
        checkpoint: {
          question: 'What command shows actual runtime and whether PostgreSQL used an Index Scan or Seq Scan?',
          options: ['SHOW TABLES', 'EXPLAIN ANALYZE', 'DESCRIBE', 'VACUUM'],
          correctIndex: 1,
          explanation: '`EXPLAIN ANALYZE` executes the query and reports real timing and plan nodes.',
        },
      },
    ],
  },
  {
    id: 'course-sec',
    skill: 'Authentication & Security',
    category: 'Backend & APIs',
    level: 'Intermediate → Advanced',
    estimatedMinutes: 50,
    tagline: 'Implement salted KDF password hashing, JWT verification, IDOR protection, and safe file uploads.',
    modules: [
      {
        id: 'sec-m1',
        title: 'Module 1: Salted KDF Password Hashing (`scrypt` / `Argon2`)',
        durationMinutes: 16,
        summary: 'Protect stored credentials even if a database backup leaks.',
        concepts: [
          'NEVER store plaintext passwords or fast unsalted SHA-256 hashes (crackable at billions/sec on GPUs).',
          'Use slow, salted, memory/CPU-hard algorithms (`scrypt`, `bcrypt`, `Argon2`) with a unique random salt per user.',
          'Compare hashes using `crypto.timingSafeEqual` to prevent timing side-channel leaks.',
        ],
        codeTitle: 'Per-User Salted `scrypt` Verification',
        codeSnippet: `const [salt, keyHex] = storedHash.split(':');
const derived = crypto.scryptSync(password, salt, 64);
const ok = crypto.timingSafeEqual(Buffer.from(keyHex, 'hex'), derived);`,
        doTip: 'Strip `passwordHash` immediately via a `sanitizeUser()` helper before sending any user object.',
        avoidTip: 'Never log passwords or JWT secrets in console output.',
        labPrompt: 'Why does each user need a unique random salt before hashing?',
        labSolution: 'Unique salts defeat precomputed rainbow tables and prevent two users with identical passwords from sharing identical hashes.',
        checkpoint: {
          question: 'Why use `scrypt`/`bcrypt`/`Argon2` instead of plain `SHA-256` for passwords?',
          options: [
            'Fast hashes let GPUs brute-force billions of guesses/sec, whereas salted KDFs resist brute force and rainbow tables',
            'SHA-256 rejects letters',
            'Salts encrypt JWT headers',
            'SHA-256 is slower',
          ],
          correctIndex: 0,
          explanation: 'Memory/CPU-hard salted KDFs slow offline password cracking dramatically.',
        },
      },
      {
        id: 'sec-m2',
        title: 'Module 2: JWT Session Security & IDOR Prevention',
        durationMinutes: 17,
        summary: 'Verify ownership server-side from verified tokens, never client-supplied IDs.',
        concepts: [
          'Verify JWT signatures with strong secrets and check a server-side revocation list (`jti`) on logout.',
          'Prevent IDOR (Insecure Direct Object Reference) by scoping queries strictly with `{ _id: resourceId, userId: req.user._id }`.',
          'Never trust `req.body.userId` or `req.query.role` for authorization.',
        ],
        codeTitle: 'IDOR-Safe Ownership Query',
        codeSnippet: `const doc = await roadmaps.findOne({ _id: req.params.id, userId: req.user._id });
if (!doc) return res.status(404).json({ error: 'Not found' });`,
        doTip: 'Derive acting user identity ONLY from the verified auth token (`req.user._id`).',
        avoidTip: 'Never rely on UUIDs alone for privacy without checking server-side ownership.',
        labPrompt: 'What vulnerability exists in `DELETE /api/notes/:id` if it deletes by `id` without checking `userId === req.user._id`?',
        labSolution: 'IDOR (Insecure Direct Object Reference): any signed-in user could delete other users’ notes.',
        checkpoint: {
          question: 'What is the primary defense against IDOR on `DELETE /api/roadmaps/:id`?',
          options: [
            'Using UUIDs alone',
            'Verifying server-side that the resource’s owner matches the authenticated `req.user.id`',
            'Hiding buttons in CSS',
            'Sending userId in query params',
          ],
          correctIndex: 1,
          explanation: 'Always enforce ownership checks against the verified authenticated user.',
        },
      },
      {
        id: 'sec-m3',
        title: 'Module 3: Input Validation, File Upload Safety & OWASP Top 10',
        durationMinutes: 17,
        summary: 'Validate magic bytes, size limits, and sanitize outputs against XSS/injection.',
        concepts: [
          'Check uploaded files by size limits AND binary magic header (`%PDF-`), not client filename alone.',
          'Use parameterized queries (never string-concatenated SQL) and escape untrusted HTML.',
          'Configure CORS explicitly and keep API keys out of browser client bundles.',
        ],
        codeTitle: 'Server-Side PDF Header Check',
        codeSnippet: `if (!buffer.subarray(0, 8).toString('ascii').startsWith('%PDF-')) {
  throw new Error('Only valid PDF files are accepted');
}`,
        doTip: 'Render user-provided strings through standard React JSX bindings (escaped automatically), avoiding `dangerouslySetInnerHTML`.',
        avoidTip: 'Never embed server secrets or private third-party API keys inside Vite `VITE_*` client variables.',
        labPrompt: 'Why check magic bytes (`%PDF-`) on the server in addition to `<input accept=".pdf">`?',
        labSolution: 'Browser attributes are trivial to bypass; attackers can rename an HTML or script file to `.pdf` before POSTing.',
        checkpoint: {
          question: 'Why validate uploaded PDFs by `%PDF-` magic bytes and size limits on the server?',
          options: [
            'Client filenames/MIME headers can be spoofed; server signature & size checks block malformed or oversized payloads',
            'Browsers strip `.pdf` extensions',
            'Magic bytes compress PDFs',
            'Size limits encrypt tokens',
          ],
          correctIndex: 0,
          explanation: 'Server-side content validation protects parsing pipelines against spoofed files.',
        },
      },
    ],
  },
  {
    id: 'course-async',
    skill: 'Async & Concurrency',
    category: 'Backend & APIs',
    level: 'Intermediate',
    estimatedMinutes: 45,
    tagline: 'Design responsive concurrent I/O, bounded worker queues, and race-free tasks.',
    modules: [
      {
        id: 'as-m1',
        title: 'Module 1: I/O-Bound (`asyncio`) vs CPU-Bound (`multiprocessing`)',
        durationMinutes: 15,
        summary: 'Match concurrency model to workload bottleneck.',
        concepts: [
          'I/O-bound tasks (HTTP requests, DB calls) wait on networks → `asyncio` / async-await lets one thread juggle thousands concurrently.',
          'CPU-bound tasks (video/matrix crunching) in Python hit the GIL in threads → use `multiprocessing` / worker processes.',
          'Always enforce timeouts and bounded semaphores (`asyncio.Semaphore(10)`) when fanning out external calls.',
        ],
        codeTitle: 'Bounded Concurrent Gather in Python',
        codeSnippet: `sem = asyncio.Semaphore(5)
async def fetch_safe(url):
    async with sem:
        return await client.get(url, timeout=10.0)`,
        doTip: 'Use semaphores to avoid overwhelming downstream APIs or exhausting open file descriptors.',
        avoidTip: 'Never fire 10,000 unbounded concurrent HTTP requests with `asyncio.gather(*all_urls)`.',
        labPrompt: 'Which model scales 500 concurrent HTTP webhook deliveries cleanly: `asyncio` or 500 OS processes?',
        labSolution: '`asyncio` (with bounded concurrency) handles hundreds of I/O waits using negligible memory compared to 500 OS processes.',
        checkpoint: {
          question: 'Why does `asyncio` accelerate I/O-bound Python tasks while `multiprocessing` helps CPU-bound tasks?',
          options: [
            '`asyncio` overlaps network waits cooperatively, while separate processes bypass the GIL across CPU cores',
            '`asyncio` spawns remote VMs',
            '`multiprocessing` works only on Windows',
            'Threads share no memory',
          ],
          correctIndex: 0,
          explanation: 'Cooperative async handles I/O waits; separate processes parallelize CPU bytecode.',
        },
      },
      {
        id: 'as-m2',
        title: 'Module 2: Background Queues, Retries & Dead-Letter Handling',
        durationMinutes: 15,
        summary: 'Offload slow emails, PDFs, and scraping jobs cleanly with exponential backoff.',
        concepts: [
          'Return `202 Accepted` with a job ID for slow multi-second tasks rather than risking HTTP gateway timeouts.',
          'Retry transient errors using exponential backoff + random jitter (`2s, 4s, 8s`) so services don’t stampede.',
          'Move permanently failing jobs to a Dead-Letter Queue (DLQ) for inspection.',
        ],
        codeTitle: 'Exponential Backoff with Jitter',
        codeSnippet: `delay = (2 ** attempt) + random.uniform(0, 0.5)
await asyncio.sleep(delay)`,
        doTip: 'Only retry transient failures (network timeouts, 429, 503) — never retry 400 Bad Request.',
        avoidTip: 'Don’t retry infinitely without a `max_attempts` cap.',
        labPrompt: 'Why add random jitter to exponential retry delays?',
        labSolution: 'Jitter spreads out retries from thousands of failing clients so they don’t hit the recovering server at the exact same millisecond.',
        checkpoint: {
          question: 'Which errors should a background worker queue retry?',
          options: [
            '400 Validation errors',
            'Transient 429/503 or network timeouts with capped exponential backoff',
            '401 Bad password',
            'SyntaxErrors',
          ],
          correctIndex: 1,
          explanation: 'Retrying transient faults recovers gracefully; retrying bad inputs wastes resources.',
        },
      },
      {
        id: 'as-m3',
        title: 'Module 3: Race Conditions & Write Serialization',
        durationMinutes: 15,
        summary: 'Prevent corrupted files or lost updates under simultaneous requests.',
        concepts: [
          'Concurrent read-modify-write operations on shared state can drop updates unless serialized via locks or atomic DB ops.',
          'In Node/embedded file stores, chain writes through a Promise queue and write via temp-file + atomic `rename()`.',
          'In SQL/Redis, prefer atomic increments (`SET count = count + 1`, `INCR`).',
        ],
        codeTitle: 'Promise-Serialized Atomic File Persistence',
        codeSnippet: `writeQueue = writeQueue.then(async () => {
  await fs.writeFile(tempPath, json);
  await fs.rename(tempPath, dbPath);
});`,
        doTip: 'Write to a `.tmp` file then `rename()` so a crash mid-write never corrupts the live JSON DB.',
        avoidTip: 'Never run concurrent unqueued `fs.writeFile` calls to the same file.',
        labPrompt: 'What happens if two users submit edits simultaneously to a non-queued `read -> modify -> writeFile` JSON store?',
        labSolution: 'Lost update: the second write overwrites the first user’s edit, or overlapping writes corrupt JSON.',
        checkpoint: {
          question: 'Why write to a temporary file and `rename()` instead of overwriting a JSON store directly?',
          options: [
            'Atomic rename prevents partial/corrupted files if the process crashes mid-write',
            'It compresses files to zip',
            'It runs on GPU',
            'It avoids UTF-8',
          ],
          correctIndex: 0,
          explanation: 'Temp-write + atomic rename preserves valid prior file state on crash.',
        },
      },
    ],
  },
  {
    id: 'course-oop',
    skill: 'OOP & Design Patterns',
    category: 'CS & Engineering',
    level: 'Intermediate',
    estimatedMinutes: 50,
    tagline: 'Apply SOLID principles, Strategy/Repository patterns, and clean decoupled architecture.',
    modules: [
      {
        id: 'oop-m1',
        title: 'Module 1: SOLID Principles in Real Services',
        durationMinutes: 17,
        summary: 'Keep modules small, focused, and easy to swap or test.',
        concepts: [
          'Single Responsibility: separate HTTP routing, domain business rules, and database persistence.',
          'Dependency Inversion: domain services depend on clean collection/provider interfaces rather than concrete vendors.',
          'Open/Closed: add new careers or AI providers via data/strategy registration without rewriting core loops.',
        ],
        codeTitle: 'Repository Abstraction Example',
        codeSnippet: `// Domain engine calls getCollection('users').findOne(...)
// Works seamlessly on BOTH MongoDB Atlas and Embedded JSON Store!`,
        doTip: 'Keep pure math/scoring functions (`computeReadinessScore`) completely free of Express `req/res` or DB dependencies.',
        avoidTip: 'Avoid 800-line controller files mixing SQL strings, HTTP headers, and business scoring.',
        labPrompt: 'How does Dependency Inversion make swapping from local JSON storage to MongoDB painless?',
        labSolution: 'Routes depend on a shared `getCollection()` repository interface (`findOne`, `updateOne`), so swapping the backend adapter leaves routes untouched.',
        checkpoint: {
          question: 'Which SOLID principle says business logic should depend on abstractions rather than concrete infrastructure?',
          options: ['Single Responsibility', 'Dependency Inversion Principle', 'Liskov Substitution', 'Interface Segregation'],
          correctIndex: 1,
          explanation: 'Dependency Inversion decouples core logic from storage/API specifics.',
        },
      },
      {
        id: 'oop-m2',
        title: 'Module 2: Strategy & Factory Patterns',
        durationMinutes: 17,
        summary: 'Swap algorithms cleanly without sprawling `if/elif` spaghetti.',
        concepts: [
          'Strategy Pattern encapsulates interchangeable implementations (Gemini, OpenAI, Built-in Engine) behind one contract.',
          'Composition over Inheritance: combine small behaviors instead of deep 5-level class hierarchies.',
          'Factory helpers instantiate the right configured adapter at runtime.',
        ],
        codeTitle: 'Interchangeable Provider Strategy',
        codeSnippet: `const providers = { gemini: callGemini, openai: callOpenAI };
const fn = providers[provider];
const result = fn ? await fn(prompt) : runBuiltinEngine(prompt);`,
        doTip: 'Prefer lookup tables/maps over long `switch` or `if/else` chains for variants.',
        avoidTip: 'Don’t over-engineer tiny 10-line helpers with 5 abstract classes — keep abstractions earned.',
        labPrompt: 'Refactor an `if (type === "pdf") ... else if (type === "txt") ...` parser using a strategy map.',
        labSolution: `const parsers = { pdf: parsePdf, txt: parseText }; const parsed = await parsers[fileType](input);`,
        checkpoint: {
          question: 'Which pattern best lets one `analyzeResume()` contract switch between Gemini, OpenAI, and a Local Engine?',
          options: ['Singleton global state', 'Strategy Pattern', '6-level inheritance', 'Busy polling'],
          correctIndex: 1,
          explanation: 'Strategy encapsulates interchangeable algorithms behind a common interface.',
        },
      },
      {
        id: 'oop-m3',
        title: 'Module 3: Clean Refactoring & Avoiding Duplication',
        durationMinutes: 16,
        summary: 'Write code a senior reviewer approves immediately.',
        concepts: [
          'Use early returns to keep nesting shallow instead of deep `if { if { if { ... } } }`.',
          'Extract shared helpers when two handlers share non-trivial logic.',
          'Comment the non-obvious *why* (e.g., race condition guards), not the obvious *what*.',
        ],
        codeTitle: 'Shallow Early-Return Guard',
        codeSnippet: `if (!user) return null;
if (!user.active) return { status: 'inactive' };
return computeScore(user);`,
        doTip: 'Name functions by exact intent (`computeSkillGapAnalysis`, `applySkillBoost`).',
        avoidTip: 'Avoid copy-pasting the same 20-line transformation across 3 routes.',
        labPrompt: 'Simplify `if (a) { if (b) { return doWork(); } } return null;` with early returns.',
        labSolution: `if (!a || !b) return null;
return doWork();`,
        checkpoint: {
          question: 'What is the readability benefit of guard clauses / early returns?',
          options: [
            'Eliminates deep nested indentation by handling edge cases upfront',
            'Runs code in parallel',
            'Disables garbage collection',
            'Requires TypeScript',
          ],
          correctIndex: 0,
          explanation: 'Guard clauses keep the happy path flat and easy to scan.',
        },
      },
    ],
  },
  {
    id: 'course-dsa',
    skill: 'Data Structures & Algorithms',
    category: 'CS & Engineering',
    level: 'Beginner → Advanced',
    estimatedMinutes: 70,
    tagline: 'Master Big-O, hash maps, binary search, BFS/DFS graphs, heaps, and dynamic programming.',
    modules: [
      {
        id: 'dsa-m1',
        title: 'Module 1: Big-O, Hash Maps & Two Pointers',
        durationMinutes: 22,
        summary: 'Turn O(N^2) brute force into O(N) linear solutions.',
        concepts: [
          'Hash maps trade O(N) space for O(1) lookup (e.g., Two-Sum, frequency counts, anagram checks).',
          'Two Pointers & Sliding Window solve sorted-array pairs and contiguous subarray problems in O(N) time and O(1) space.',
          'Always state time and space complexity clearly.',
        ],
        codeTitle: 'O(N) Sliding Window Max Sum',
        codeSnippet: `def max_subarray_k(nums, k):
    window = sum(nums[:k])
    best = window
    for i in range(k, len(nums)):
        window += nums[i] - nums[i - k]
        best = max(best, window)
    return best`,
        doTip: 'Ask: "Can a Hash Map or Sliding Window eliminate my inner loop?"',
        avoidTip: 'Don’t sort unnecessarily (`O(N log N)`) if a hash map solves it in `O(N)`.',
        labPrompt: 'Find two indices in `nums` adding to `target` in O(N) time.',
        labSolution: `seen = {}
for i, x in enumerate(nums):
    if target - x in seen: return [seen[target - x], i]
    seen[x] = i`,
        checkpoint: {
          question: 'What is the worst-case time complexity of binary search on a sorted array of N items?',
          options: ['O(1)', 'O(log N)', 'O(N)', 'O(N log N)'],
          correctIndex: 1,
          explanation: 'Binary search halves the remaining search space on every step.',
        },
      },
      {
        id: 'dsa-m2',
        title: 'Module 2: Trees, BFS Shortest Paths & DFS Recursion',
        durationMinutes: 24,
        summary: 'Traverse hierarchical trees and connected graphs accurately.',
        concepts: [
          'BFS (`collections.deque` queue) explores level-by-level and guarantees shortest paths in unweighted graphs.',
          'DFS explores deep branches via recursion/stack — ideal for cycle detection, topological order, and path enumeration.',
          'Always track a `visited` set on graphs to avoid infinite cycles.',
        ],
        codeTitle: 'BFS Shortest Path in Unweighted Graph',
        codeSnippet: `from collections import deque
q = deque([(start, 0)])
visited = {start}
while q:
    node, dist = q.popleft()
    if node == goal: return dist
    for nei in adj[node]:
        if nei not in visited:
            visited.add(nei); q.append((nei, dist + 1))`,
        doTip: 'Mark `visited.add(nei)` WHEN pushing onto the BFS queue (not when popping) to prevent duplicate enqueues.',
        avoidTip: 'Never use `list.pop(0)` for a BFS queue in Python — that’s O(N); always use `deque.popleft()`.',
        labPrompt: 'Why does BFS guarantee the shortest unweighted path while DFS does not?',
        labSolution: 'BFS visits all nodes at distance 1, then distance 2, etc., so the first visit to target is guaranteed minimal edges.',
        checkpoint: {
          question: 'Which traversal guarantees finding the shortest path (fewest edges) in an unweighted graph?',
          options: ['DFS', 'BFS', 'Union-Find', 'Pre-order'],
          correctIndex: 1,
          explanation: 'Layer-by-layer BFS discovers minimum-edge paths first.',
        },
      },
      {
        id: 'dsa-m3',
        title: 'Module 3: Heaps (`heapq`) & Dynamic Programming Basics',
        durationMinutes: 24,
        summary: 'Solve top-K streaming queries and overlapping subproblems efficiently.',
        concepts: [
          'A fixed Min-Heap of size K finds the Top-K largest elements in O(N log K) time and O(K) space.',
          'DP applies whenever a problem has optimal substructure and overlapping subproblems (memoize or bottom-up table).',
          'Start DP by defining `dp[i]` clearly in plain English before writing transitions.',
        ],
        codeTitle: 'O(N log K) Top-K Largest Stream',
        codeSnippet: `import heapq
def top_k(stream, k):
    heap = []
    for x in stream:
        if len(heap) < k: heapq.heappush(heap, x)
        elif x > heap[0]: heapq.heapreplace(heap, x)
    return sorted(heap, reverse=True)`,
        doTip: 'Use a Min-Heap for Top-K Largest and a Max-Heap (negated values in Python) for K Smallest.',
        avoidTip: 'Never sort a 10M stream repeatedly on every insert.',
        labPrompt: 'Define `dp[i]` and transition for Climbing Stairs (1 or 2 steps at a time).',
        labSolution: '`dp[i]` = number of ways to reach step `i`. `dp[i] = dp[i-1] + dp[i-2]` with `dp[0]=1, dp[1]=1`.',
        checkpoint: {
          question: 'Which structure maintains the K largest elements of a 10M number stream most efficiently?',
          options: ['Sort on each insert', 'Fixed-size Min-Heap of size K', 'Singly linked list', 'Hash set'],
          correctIndex: 1,
          explanation: 'Min-Heap of size K runs in O(log K) per element and O(K) space.',
        },
      },
    ],
  },
  {
    id: 'course-sysdesign',
    skill: 'System Design',
    category: 'CS & Engineering',
    level: 'Intermediate → Advanced',
    estimatedMinutes: 60,
    tagline: 'Architect caching, load balancing, sharding, async queues, and fault-tolerant systems.',
    modules: [
      {
        id: 'sd-m1',
        title: 'Module 1: Load Balancers, Caching & Cache-Aside Pattern',
        durationMinutes: 20,
        summary: 'Scale read-heavy services from hundreds to millions of requests.',
        concepts: [
          'Stateless application servers behind a Load Balancer scale horizontally effortlessly (store session state in Redis/DB, not server RAM).',
          'Cache-Aside: check Redis → on miss, read DB → populate Redis with TTL → return.',
          'Add CDNs in front of static React bundles & images to serve globally at the edge.',
        ],
        codeTitle: 'Cache-Aside Flow',
        codeSnippet: `let val = await redis.get(key);
if (!val) {
  val = await db.findOne(key);
  await redis.set(key, JSON.stringify(val), { EX: 300 });
}`,
        doTip: 'Always set a TTL expiration on cached entries and invalidate/update on writes.',
        avoidTip: 'Never store user sessions only in single-server memory if scaling multiple app replicas.',
        labPrompt: 'Why pair a short jittered TTL with Cache-Aside on popular keys?',
        labSolution: 'Prevent stale data indefinitely AND avoid "thundering herd" simultaneous cache expirations hitting the DB together.',
        checkpoint: {
          question: 'How does the Cache-Aside pattern behave on a cache miss?',
          options: [
            'Cache queries SQL via triggers',
            'App queries DB, returns result, and writes it into cache with a TTL for subsequent reads',
            'Load balancer rejects request',
            'Client retries 5x',
          ],
          correctIndex: 1,
          explanation: 'Application coordinates reading DB on miss and warming cache.',
        },
      },
      {
        id: 'sd-m2',
        title: 'Module 2: Database Scaling (Read Replicas, Sharding & Queues)',
        durationMinutes: 20,
        summary: 'Eliminate write bottlenecks and isolate spiky traffic.',
        concepts: [
          'Add Read Replicas for read-heavy dashboards; keep writes going to the Primary.',
          'Shard horizontally only when single-node writes/storage saturate (pick a high-cardinality shard key avoiding hot spots).',
          'Pair Message Queues (Kafka/RabbitMQ/SQS) + Idempotency Keys for reliable async emails, billing, and webhooks.',
        ],
        codeTitle: 'Decoupled Async Worker Flow',
        codeSnippet: `API -> Validate + Save Order (DB) -> Enqueue Job (Idempotency Key) -> 202 Accepted
Worker -> Consume Job -> Check Idempotency -> Execute Side Effect`,
        doTip: 'Estimate QPS, storage/year, and read:write ratio upfront before drawing boxes.',
        avoidTip: 'Don’t shard prematurely — indexing, caching, and read replicas solve 95% of early bottlenecks.',
        labPrompt: 'Why pair idempotency keys with message queues for payment workflows?',
        labSolution: 'Queues smooth traffic spikes and enable retries; idempotency keys guarantee duplicate retries never double-charge.',
        checkpoint: {
          question: 'Why combine idempotency keys with message queues for payment/email pipelines?',
          options: [
            'Eliminates databases',
            'Decouples slow tasks asynchronously while preventing duplicate charges/emails on worker retries',
            'Bypasses TLS',
            'Stops horizontal scaling',
          ],
          correctIndex: 1,
          explanation: 'At-least-once queue delivery + idempotency = safe exactly-once effects.',
        },
      },
      {
        id: 'sd-m3',
        title: 'Module 3: Rate Limiting, Circuit Breakers & Observability',
        durationMinutes: 20,
        summary: 'Protect services against cascading failures and traffic spikes.',
        concepts: [
          'Token Bucket & Sliding Window rate limiters shield APIs from abusive traffic.',
          'Circuit breakers fail fast when a downstream dependency degrades, preserving threads.',
          'Three pillars of observability: Structured Logs, Metrics (p95 latency, 5xx rate), and Distributed Traces.',
        ],
        codeTitle: 'Health & Readiness Probes',
        codeSnippet: `GET /api/health  -> checks process + DB connectivity -> 200 OK or 503 Unavailable`,
        doTip: 'Design every system review around trade-offs (consistency vs availability, latency vs cost).',
        avoidTip: 'Never expose unauthenticated admin or bulk export endpoints without rate limiting.',
        labPrompt: 'What happens if a slow third-party API takes 30s per call and your service has no timeout or circuit breaker?',
        labSolution: 'Thread/connection pools fill up waiting 30s per request, causing cascading outage across unrelated endpoints.',
        checkpoint: {
          question: 'What does a Circuit Breaker protect against in distributed systems?',
          options: [
            'Power surges',
            'Cascading latency and thread exhaustion when a downstream dependency keeps failing/timing out',
            'CSS conflicts',
            'Git merge conflicts',
          ],
          correctIndex: 1,
          explanation: 'Failing fast prevents one degraded dependency from taking down the whole platform.',
        },
      },
    ],
  },
  {
    id: 'course-git',
    skill: 'Git & GitHub',
    category: 'CS & Engineering',
    level: 'Beginner → Intermediate',
    estimatedMinutes: 40,
    tagline: 'Collaborate cleanly with feature branches, PR reviews, safe reverts, and git bisect.',
    modules: [
      {
        id: 'git-m1',
        title: 'Module 1: Feature Branches & Clean Pull Requests',
        durationMinutes: 13,
        summary: 'Keep `main` green and ship focused reviewable changes.',
        concepts: [
          'Create descriptive branches (`feat/resume-builder`, `fix/quiz-count`) rather than committing straight to `main`.',
          'Write concise imperative commit messages explaining *why* a change exists.',
          'Use `.gitignore` so `node_modules/`, `.env`, build artifacts, and local DB files never enter Git.',
        ],
        codeTitle: 'Standard Feature Branch Workflow',
        codeSnippet: `git checkout -b feat/resume-builder
git add -p
git commit -m "Add AI resume quality score and PDF export"
git push -u origin feat/resume-builder`,
        doTip: 'Review `git diff` before every commit to catch stray debug logs or secrets.',
        avoidTip: 'Never commit `.env` files, API keys, or `node_modules/` to Git.',
        labPrompt: 'What files should always live in `.gitignore` for a Node/React project?',
        labSolution: '`node_modules/`, `.env`, `.env.local`, `dist/`, and local temp database/log files.',
        checkpoint: {
          question: 'What should NEVER be committed to Git history?',
          options: ['README.md', 'package.json', 'API keys / .env secrets and node_modules', 'Unit tests'],
          correctIndex: 2,
          explanation: 'Secrets stay out of Git history and dependencies install via lockfiles.',
        },
      },
      {
        id: 'git-m2',
        title: 'Module 2: Safe Undos (`git revert` vs `reset`)',
        durationMinutes: 13,
        summary: 'Undo mistakes cleanly without breaking teammates’ branches.',
        concepts: [
          '`git revert <hash>` creates a brand-new inverse commit — safe for commits ALREADY pushed to shared `main`.',
          '`git reset` rewrites commit history — use only on local unpushed branches.',
          'Use `git stash` to temporarily set aside uncommitted edits when switching branches.',
        ],
        codeTitle: 'Safe Public Undo',
        codeSnippet: `git revert abc1234
git push origin main`,
        doTip: 'Prefer `git revert` on shared branches to preserve team history.',
        avoidTip: 'Never `git push --force` onto shared `main`.',
        labPrompt: 'A buggy commit was already pushed to `main` an hour ago. Which command safely undoes it?',
        labSolution: '`git revert <commit-hash>` followed by a normal `git push`.',
        checkpoint: {
          question: 'What is the safest command to undo a commit already pushed to shared `main`?',
          options: ['git reset --hard && push --force', 'git revert <commit-hash>', 'git branch -D main', 'Delete .git'],
          correctIndex: 1,
          explanation: '`git revert` appends an inverse commit without rewriting shared history.',
        },
      },
      {
        id: 'git-m3',
        title: 'Module 3: Pinpointing Bugs with `git bisect` & Secret Hygiene',
        durationMinutes: 14,
        summary: 'Find the exact commit that broke tests in O(log N) steps.',
        concepts: [
          '`git bisect` performs automated binary search between a known good commit and a bad commit.',
          'Run `git bisect run npm test` to let Git locate the failing commit automatically!',
          'If a secret is ever pushed to remote, rotate/revoke that key immediately (deleting in a later commit isn’t enough).',
        ],
        codeTitle: 'Automated `git bisect` Bug Hunt',
        codeSnippet: `git bisect start
git bisect bad HEAD
git bisect good v1.0.0
git bisect run npm test`,
        doTip: 'Rotate any credential immediately if it ever touches a remote repository.',
        avoidTip: 'Don’t just delete a leaked secret in a follow-up commit and assume it’s gone — Git keeps full history.',
        labPrompt: 'How many steps does `git bisect` take across 1,000 commits?',
        labSolution: 'About `log2(1000) ≈ 10` steps.',
        checkpoint: {
          question: 'Which Git command binary-searches history to find which commit introduced a bug?',
          options: ['git blame', 'git bisect', 'git cherry-pick', 'git reflog'],
          correctIndex: 1,
          explanation: '`git bisect` binary-searches commits in O(log N) time.',
        },
      },
    ],
  },
  {
    id: 'course-testing',
    skill: 'Testing & Debugging',
    category: 'CS & Engineering',
    level: 'Beginner → Intermediate',
    estimatedMinutes: 45,
    tagline: 'Write fast deterministic tests, isolate external I/O, and debug root causes systematically.',
    modules: [
      {
        id: 'tst-m1',
        title: 'Module 1: The Test Pyramid (Unit vs Integration vs E2E)',
        durationMinutes: 15,
        summary: 'Balance fast unit tests with end-to-end confidence.',
        concepts: [
          'Unit tests verify pure functions/calculations in milliseconds with zero network or DB.',
          'Integration tests verify routes + database persistence against an isolated temp DB.',
          'E2E browser tests verify real user flows (login → action → persisted state).',
        ],
        codeTitle: 'Isolated Node Test Pattern',
        codeSnippet: `test('Readiness score reflects quiz + roadmap progress', () => {
  const result = computeReadinessScore({ studentSkills, careerId: 'data-analyst', ... });
  assert.ok(result.overallScore >= 40);
});`,
        doTip: 'Run fast unit/integration tests after every change; never skip failing assertions.',
        avoidTip: 'Don’t let tests depend on live shared production databases or hardcoded global state.',
        labPrompt: 'Why run tests against an isolated temp DB file (`os.tmpdir()`) instead of the live app DB?',
        labSolution: 'Test runs stay repeatable, isolated, and never pollute or wipe real user data.',
        checkpoint: {
          question: 'What characterizes a strong unit test?',
          options: [
            'Hits external production APIs',
            'Tests a focused unit of behavior fast, deterministically, and isolated from flaky external I/O',
            'Tests CSS colors manually',
            'Runs once per year',
          ],
          correctIndex: 1,
          explanation: 'Speed and determinism catch regressions on every edit.',
        },
      },
      {
        id: 'tst-m2',
        title: 'Module 2: Testing Observable Behavior (Not Brittle Mocks)',
        durationMinutes: 15,
        summary: 'Avoid over-mocking private implementation details.',
        concepts: [
          'Assert on returned values, HTTP status codes, and persisted state rather than spying on every internal helper call.',
          'Mock only external boundaries (third-party payment/LLM HTTP calls or clocks).',
          'Test boundary & invalid inputs (`empty file`, `wrong password`, `400`, `401`).',
        ],
        codeTitle: 'Testing Real Error Paths',
        codeSnippet: `const badLogin = await apiFetch('/api/auth/login', { method: 'POST', body: { email, password: 'wrong' } });
assert.equal(badLogin.status, 401);`,
        doTip: 'Every bug fix should earn a regression test proving it cannot quietly return.',
        avoidTip: 'Never relax or weaken test assertions just to make a failing test pass — fix the underlying bug.',
        labPrompt: 'What edge cases should an upload endpoint test verify besides a valid PDF?',
        labSolution: 'Missing file (400), non-PDF magic header (400), oversized file (400), and blank/image-only PDF (400).',
        checkpoint: {
          question: 'Why assert on observable behavior/outputs rather than mocking private methods?',
          options: [
            'Tests stay resilient to safe refactors while catching real functional regressions',
            'Mocks are forbidden in JS',
            'Outputs run faster on GPU',
            'Private methods skip execution',
          ],
          correctIndex: 0,
          explanation: 'Behavior-focused tests survive internal code cleanup.',
        },
      },
      {
        id: 'tst-m3',
        title: 'Module 3: Systematic Root-Cause Debugging',
        durationMinutes: 15,
        summary: 'Reproduce reliably, inspect logs & network payloads, and fix the source cause.',
        concepts: [
          'Reproduce the failure consistently first, then read exact stack trace / HTTP status / DevTools Network tab.',
          'Narrow down by bisecting: did UI fail to send, did API reject (4xx/5xx), or did DB save wrong shape?',
          'Verify the fix end-to-end across both API and live rendered UI.',
        ],
        codeTitle: 'Debugging 3-Layer Checklist',
        codeSnippet: `1. Browser Console + Network tab -> exact request payload & status code
2. Server Logs -> exact stack trace & line number
3. Stored DB record -> verify persisted state matches UI`,
        doTip: 'Check browser console AND network status codes together — a `502` or `401` reveals everything immediately.',
        avoidTip: 'Don’t guess-and-patch blindly without confirming the actual root error first.',
        labPrompt: 'A chart renders blank in React despite `/api/simulator` returning HTTP 200 JSON. What do you inspect first?',
        labSolution: 'Inspect the chart container’s computed bounding-box width/height (`flex-1` collapsing height to 0px) and console warnings.',
        checkpoint: {
          question: 'When a dashboard chart disappears despite valid 200 API data, what CSS/DOM bug is the top suspect?',
          options: [
            'Missing SQL index',
            'Zero computed container height/width on the responsive chart wrapper',
            'JWT expiry',
            'UTF-8 encoding',
          ],
          correctIndex: 1,
          explanation: 'Responsive chart wrappers collapse to 0px if parent flex containers lack explicit height.',
        },
      },
    ],
  },
  {
    id: 'course-docker',
    skill: 'Docker & CI/CD',
    category: 'Cloud & DevOps',
    level: 'Intermediate',
    estimatedMinutes: 50,
    tagline: 'Containerize apps with layer caching, multi-stage Dockerfiles, and automated GitHub Actions.',
    modules: [
      {
        id: 'dk-m1',
        title: 'Module 1: Dockerfile Layer Caching & `.dockerignore`',
        durationMinutes: 16,
        summary: 'Make container builds 10x faster and smaller.',
        concepts: [
          'Copy `package*.json` and run `npm ci` BEFORE `COPY . .` so source code edits reuse the cached `node_modules` layer.',
          'Always include `.dockerignore` (`node_modules`, `.git`, `.env`) so host artifacts don’t bloat or taint images.',
          'Use slim non-root base images (`node:22-alpine` or `python:3.12-slim`) for smaller attack surface.',
        ],
        codeTitle: 'Cache-Optimized Dockerfile Order',
        codeSnippet: `FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node
CMD ["node", "src/server.js"]`,
        doTip: 'Always switch from `root` to `USER node` / non-root user in production containers.',
        avoidTip: 'Never bake `.env` secrets directly inside `COPY . .` — pass secrets at runtime.',
        labPrompt: 'Why does copying `package.json` before `COPY . .` speed up incremental Docker builds?',
        labSolution: 'Docker caches each layer; if `package.json` hasn’t changed, `npm ci` layer stays cached even when `.js` source changes.',
        checkpoint: {
          question: 'Why place `COPY package*.json ./` and `RUN npm install` BEFORE `COPY . .`?',
          options: [
            'Docker refuses otherwise',
            'Layer caching reuses installed dependencies when only source code changes',
            'Shrinks JS files 90%',
            'Runs tests automatically',
          ],
          correctIndex: 1,
          explanation: 'Ordering stable layers first maximizes Docker build cache hits.',
        },
      },
      {
        id: 'dk-m2',
        title: 'Module 2: Multi-Stage Builds',
        durationMinutes: 17,
        summary: 'Strip build compilers and devDependencies from production images.',
        concepts: [
          'Build React/Vite or compile TypeScript inside a `builder` stage, then copy ONLY `dist/` into a clean runtime stage.',
          'Reduces image size from ~1 GB down to ~80–150 MB and cuts CVE vulnerabilities.',
          'Combine frontend static bundle + backend API into one clean deployable container.',
        ],
        codeTitle: 'Two-Stage Frontend + Backend Dockerfile',
        codeSnippet: `FROM node:22-alpine AS ui-builder
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
COPY backend/package*.json ./backend/
RUN cd backend && npm ci --omit=dev
COPY backend/ ./backend/
COPY --from=ui-builder /ui/dist ./frontend/dist
CMD ["node", "backend/src/server.js"]`,
        doTip: 'Pin base image major tags (`node:22-alpine`) instead of floating `:latest`.',
        avoidTip: 'Don’t leave TypeScript compilers, Vite devDependencies, or test fixtures in final runtime images.',
        labPrompt: 'What is the biggest security & size win of multi-stage Dockerfiles?',
        labSolution: 'Build toolchains and devDependencies remain strictly in the discarded builder stage while only minimal runtime files ship.',
        checkpoint: {
          question: 'What is the main advantage of a multi-stage Dockerfile?',
          options: [
            'Runs database in same PID',
            'Leaves build tools & devDependencies in builder stage while shipping only minimal runtime artifacts',
            'Disables networking',
            'Auto-pushes to AWS',
          ],
          correctIndex: 1,
          explanation: 'Multi-stage builds dramatically reduce image size and vulnerability surface.',
        },
      },
      {
        id: 'dk-m3',
        title: 'Module 3: Automated CI/CD Pipelines (GitHub Actions)',
        durationMinutes: 17,
        summary: 'Run automated lint, test, and build checks on every pull request.',
        concepts: [
          'Continuous Integration runs tests and builds automatically before merging any PR.',
          'Store deployment secrets inside GitHub Encrypted Secrets (`${{ secrets.DEPLOY_KEY }}`).',
          'Gate production deployment strictly on green test + build jobs.',
        ],
        codeTitle: 'GitHub Actions Test + Build Workflow',
        codeSnippet: `on: [push, pull_request]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: cd backend && npm ci && npm test
      - run: cd frontend && npm ci && npm run build`,
        doTip: 'Cache npm/pip directories in CI workflows for faster feedback loops.',
        avoidTip: 'Never skip failing CI checks to rush a merge to `main`.',
        labPrompt: 'List the 3 steps a healthy CI workflow runs on every pull request.',
        labSolution: '1) Install locked dependencies (`npm ci`), 2) Run backend/unit tests (`npm test`), 3) Verify production build (`npm run build`).',
        checkpoint: {
          question: 'Why run `npm ci` instead of `npm install` in CI/CD pipelines?',
          options: [
            '`npm ci` installs cleanly from `package-lock.json` reproducibly and fails if lockfile drifts',
            '`npm ci` deletes tests',
            '`npm ci` skips devDependencies always',
            'It uses Python',
          ],
          correctIndex: 0,
          explanation: '`npm ci` guarantees deterministic lockfile-exact builds.',
        },
      },
    ],
  },
  {
    id: 'course-cloud',
    skill: 'Cloud Platforms (AWS/GCP)',
    category: 'Cloud & DevOps',
    level: 'Beginner → Intermediate',
    estimatedMinutes: 45,
    tagline: 'Deploy serverless containers, object storage, and least-privilege IAM policies securely.',
    modules: [
      {
        id: 'cl-m1',
        title: 'Module 1: Managed Containers, Serverless & Object Storage',
        durationMinutes: 15,
        summary: 'Pick the right managed cloud primitive without babysitting VMs.',
        concepts: [
          'Use Cloud Run / App Runner / Render for stateless containerized web apps with auto-HTTPS.',
          'Store uploaded PDFs/images in Object Storage (S3 / GCS) — never local ephemeral container disks in production!',
          'Use managed databases (MongoDB Atlas, Cloud SQL, RDS) for automated backups.',
        ],
        codeTitle: 'Cloud Stateless Architecture',
        codeSnippet: `Client -> HTTPS Load Balancer -> Cloud Run (Stateless Node/FastAPI)
                                   ├──▶ Managed DB (MongoDB Atlas / Postgres)
                                   └──▶ Object Storage (S3 / GCS for PDFs)`,
        doTip: 'Keep app instances stateless so horizontal autoscaling adds/removes containers cleanly.',
        avoidTip: 'Never store user uploads only on local container `/tmp` or disk in serverless hosts — they vanish on redeploy.',
        labPrompt: 'Why does a JSON file database reset when deployed on Render/Cloud Run free tier unless backed by managed storage?',
        labSolution: 'Container filesystems are ephemeral and wipe on every restart or new deploy; use `MONGODB_URI` or persistent volumes.',
        checkpoint: {
          question: 'Why store uploaded files in S3 / GCS instead of local container disk in cloud deployments?',
          options: [
            'Container disks are ephemeral and wiped on restarts/scaling, whereas object storage persists durably across instances',
            'S3 converts PDFs to MP3',
            'Local disk disables HTTPS',
            'Object storage is CPU RAM',
          ],
          correctIndex: 0,
          explanation: 'Stateless containers share durable cloud storage across restarts and replicas.',
        },
      },
      {
        id: 'cl-m2',
        title: 'Module 2: IAM Principle of Least Privilege & Secrets',
        durationMinutes: 15,
        summary: 'Minimize blast radius if a service credential leaks.',
        concepts: [
          'Grant every service account ONLY the exact actions and resources it requires (e.g., `s3:GetObject` on one bucket, not `*`).',
          'Never use root account keys in applications.',
          'Store DB URIs and API keys in Secret Manager / Environment Variables — never commit to code.',
        ],
        codeTitle: 'Scoped Least-Privilege Policy Concept',
        codeSnippet: `{
  "Effect": "Allow",
  "Action": ["s3:GetObject", "s3:PutObject"],
  "Resource": "arn:aws:s3:::skillnova-resumes/*"
}`,
        doTip: 'Use separate dev, staging, and prod projects/buckets so test scripts can never touch prod data.',
        avoidTip: 'Never attach `AdministratorAccess` to a web app service role.',
        labPrompt: 'What risk does granting `Admin` IAM permissions to a PDF parser service introduce?',
        labSolution: 'Any SSRF or dependency vulnerability in that parser could compromise every database, secret, and VM in your cloud account.',
        checkpoint: {
          question: 'What does the Principle of Least Privilege require for cloud IAM roles?',
          options: [
            'Giving Admin temporarily',
            'Granting only the minimal permissions and resources strictly needed for the service’s job',
            'Sharing one root key',
            'Disabling VPCs',
          ],
          correctIndex: 1,
          explanation: 'Tightly scoped permissions limit damage if credentials are compromised.',
        },
      },
      {
        id: 'cl-m3',
        title: 'Module 3: Billing Alerts, Health Checks & Observability',
        durationMinutes: 15,
        summary: 'Prevent surprise bills and catch unhealthy instances automatically.',
        concepts: [
          'Set cloud budget alerts (`50%`, `80%`, `100%`) immediately on new cloud accounts.',
          'Expose `/api/health` returning DB connectivity status for cloud load balancer readiness probes.',
          'Configure structured JSON logs so Cloud Logging / CloudWatch can filter errors easily.',
        ],
        codeTitle: 'Cloud Budget & Health Checklist',
        codeSnippet: `1. Set Budget Alert ($5 / $20 threshold)
2. Expose GET /api/health -> 200 OK
3. Stream structured JSON logs to stdout/stderr`,
        doTip: 'Cap autoscaling `max-instances` on personal/student projects to avoid runaway bill spikes.',
        avoidTip: 'Don’t leave idle paid GPU VMs running overnight — stop or auto-scale to zero.',
        labPrompt: 'Why cap `max-instances` alongside setting budget alerts on student cloud projects?',
        labSolution: 'Prevents a traffic spike or infinite retry bug from spinning up 100 containers and generating a large cloud bill.',
        checkpoint: {
          question: 'Why expose `/api/health` on cloud services?',
          options: [
            'Lets load balancers verify the container is ready before routing live user traffic',
            'Encrypts cookies',
            'Compiles React',
            'Resets MongoDB',
          ],
          correctIndex: 0,
          explanation: 'Health probes prevent routing traffic to crashed or booting containers.',
        },
      },
    ],
  },
  {
    id: 'course-linux',
    skill: 'Linux & Shell Scripting',
    category: 'Cloud & DevOps',
    level: 'Beginner → Intermediate',
    estimatedMinutes: 40,
    tagline: 'Navigate servers, inspect live logs, manage permissions, and automate shell scripts cleanly.',
    modules: [
      {
        id: 'lx-m1',
        title: 'Module 1: Live Logs, Pipes (`|`) & Text Search (`grep`)',
        durationMinutes: 14,
        summary: 'Diagnose production server logs cleanly from the terminal.',
        concepts: [
          '`tail -n 100 -f app.log` shows the last 100 lines and streams new entries live.',
          'Chain commands with pipes: `grep "ERROR" app.log | wc -l` counts error lines cleanly.',
          'Use `ps aux` / `ss -tulnp` to inspect running processes and bound ports.',
        ],
        codeTitle: 'Production Log Inspection Commands',
        codeSnippet: `tail -n 100 -f /var/log/skillnova/app.log
grep -i "timeout" app.log | tail -n 20
ss -tulnp | grep 5050`,
        doTip: 'Always check which process owns a port (`ss -tulnp` or `lsof -i :5050`) when `EADDRINUSE` occurs.',
        avoidTip: 'Avoid `cat` on multi-gigabyte log files — use `less` or `tail`.',
        labPrompt: 'Write a shell pipeline counting how many lines contain `"500"` in `access.log`.',
        labSolution: `grep -c "500" access.log   # or grep "500" access.log | wc -l`,
        checkpoint: {
          question: 'Which command displays the last 100 lines of `app.log` and streams new writes live?',
          options: ['cat app.log', 'tail -n 100 -f app.log', 'head -n 100 app.log', 'chmod 755 app.log'],
          correctIndex: 1,
          explanation: '`-f` follows appended log lines in real time.',
        },
      },
      {
        id: 'lx-m2',
        title: 'Module 2: File Permissions, Env Vars & Processes',
        durationMinutes: 13,
        summary: 'Understand `chmod`, ownership, and safe script permissions.',
        concepts: [
          '`chmod +x deploy.sh` adds execute permission; keep private keys locked (`chmod 600 ~/.ssh/id_ed25519`).',
          'Never `chmod 777` in production — it makes files world-writable by any local user.',
          'Pass runtime secrets via environment variables, never hardcoded in shell scripts.',
        ],
        codeTitle: 'Safe Script Header (`set -euo pipefail`)',
        codeSnippet: `#!/usr/bin/env bash
set -euo pipefail
echo "Starting Skill Nova check..."`,
        doTip: 'Start bash scripts with `set -euo pipefail` so any failed command stops execution immediately.',
        avoidTip: 'Never run `chmod 777` to "fix" permission errors — fix file ownership/group properly.',
        labPrompt: 'What does `set -e` at the top of a bash script do?',
        labSolution: 'Exits the script immediately if any command returns a non-zero error exit status.',
        checkpoint: {
          question: 'Why avoid `chmod 777` on server files?',
          options: [
            'Makes files readable, writable, and executable by every user on the machine, violating least privilege',
            'Compresses files',
            'Deletes symlinks',
            'Stops SSH',
          ],
          correctIndex: 0,
          explanation: 'World-writable files create severe local privilege-escalation risks.',
        },
      },
      {
        id: 'lx-m3',
        title: 'Module 3: SSH, Reverse Tunnels & Automation Basics',
        durationMinutes: 13,
        summary: 'Connect safely to remote Linux servers and forward ports cleanly.',
        concepts: [
          'Authenticate to servers with Ed25519 SSH keys rather than passwords.',
          'Keep SSH sessions alive cleanly with `-o ServerAliveInterval=30`.',
          'Use `systemd` or process managers so backend services auto-restart after reboots.',
        ],
        codeTitle: 'Resilient SSH Tunnel Flags',
        codeSnippet: `ssh -o ServerAliveInterval=30 -R 80:localhost:5050 user@host`,
        doTip: 'Verify host key fingerprints when connecting to critical production machines.',
        avoidTip: 'Never share private SSH keys (`id_ed25519`) — share only `.pub` public keys.',
        labPrompt: 'What does `-o ServerAliveInterval=30` accomplish on long-running SSH sessions?',
        labSolution: 'Sends a lightweight keepalive packet every 30 seconds so idle NAT/firewalls don’t drop the connection.',
        checkpoint: {
          question: 'Which SSH key file may you safely share with servers or GitHub?',
          options: ['id_ed25519 (private key)', 'id_ed25519.pub (public key)', 'known_hosts password', '.env'],
          correctIndex: 1,
          explanation: 'Only `.pub` public keys are shared; private keys stay secret on your machine.',
        },
      },
    ],
  },
];
