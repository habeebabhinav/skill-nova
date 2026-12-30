import crypto from 'node:crypto';
import { normalizeSkillEntry, skillsMatch } from '../data/skillTaxonomy.js';

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleWithCorrect(items, correctValue) {
  const unique = Array.from(new Set(items.map((x) => String(x))));
  const copy = [...unique];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return {
    options: copy,
    correctIndex: copy.indexOf(String(correctValue)),
  };
}

export function normalizePrompt(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function makeDynamicId(prefix) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

// Procedural generators producing genuinely fresh, non-repeating questions with exact computed answers
const SKILL_GENERATORS = {
  Python: [
    () => {
      const start = randInt(3, 8);
      const step = randInt(2, 3);
      const limit = start + step * randInt(3, 5);
      const mod = pickRandom([2, 3]);
      const mult = randInt(2, 4);
      const arr = [];
      for (let x = start; x < limit; x += step) {
        if (x % mod === 0) arr.push(x * mult);
      }
      const correct = `[${arr.join(', ')}]`;
      const wrong1 = `[${Array.from({ length: Math.ceil((limit - start) / step) }, (_, i) => (start + i * step) * mult).join(', ')}]`;
      const wrong2 = `[${arr.map((v) => Math.floor(v / mult)).join(', ')}]`;
      const wrong3 = `[${arr.map((v) => v + mult).join(', ')}]`;
      const { options, correctIndex } = shuffleWithCorrect([correct, wrong1, wrong2, wrong3], correct);
      return {
        difficulty: 'beginner',
        question: `What is the output of \`[n * ${mult} for n in range(${start}, ${limit}, ${step}) if n % ${mod} == 0]\` in Python?`,
        options,
        correctIndex,
        explanation: `Iterating range(${start}, ${limit}, ${step}) and keeping multiples of ${mod}, then multiplying each by ${mult}, yields ${correct}.`,
      };
    },
    () => {
      const a = randInt(2, 9);
      const b = randInt(10, 19);
      const c = randInt(20, 29);
      const d = randInt(1, 5);
      const nums = [a, b, a, c, b, d];
      const uniqSum = Array.from(new Set(nums)).reduce((s, v) => s + v, 0);
      const allSum = nums.reduce((s, v) => s + v, 0);
      const correct = String(uniqSum);
      const { options, correctIndex } = shuffleWithCorrect(
        [correct, String(allSum), String(uniqSum - d), String(a + b + c)],
        correct
      );
      return {
        difficulty: 'beginner',
        question: `In Python, what does \`sum(set([${nums.join(', ')}]))\` evaluate to?`,
        options,
        correctIndex,
        explanation: `\`set()\` removes duplicate elements, leaving {${Array.from(new Set(nums)).join(', ')}}, whose sum is ${uniqSum}.`,
      };
    },
    () => {
      const keys = pickRandom([
        ['alice', 'bob', 'cara'],
        ['cpu', 'ram', 'disk'],
        ['mon', 'tue', 'wed'],
      ]);
      const v1 = randInt(10, 40);
      const v2 = randInt(5, 19);
      const def = randInt(2, 9);
      const target = pickRandom([keys[2], 'other']);
      const ans = v1 + def;
      const { options, correctIndex } = shuffleWithCorrect(
        [String(ans), String(v1), String(v1 + v2), `KeyError`],
        String(ans)
      );
      return {
        difficulty: 'intermediate',
        question: `Given \`cfg = {'${keys[0]}': ${v1}, '${keys[1]}': ${v2}}\`, what is \`cfg.get('${keys[0]}', 0) + cfg.get('${target}', ${def})\`?`,
        options,
        correctIndex,
        explanation: `\`cfg.get('${keys[0]}', 0)\` returns ${v1}, and since '${target}' is missing, \`cfg.get('${target}', ${def})\` returns fallback ${def}, totaling ${ans}.`,
      };
    },
    () => {
      const word = pickRandom(['SkillNova', 'DataPipeline', 'Analytics', 'Developer', 'VectorStore']);
      const s1 = randInt(1, 3);
      const s2 = randInt(5, word.length);
      const sliced = word.slice(s1, s2);
      const wrong1 = word.slice(s1, s2 + 1) === sliced ? word.slice(s1 - 1, s2) : word.slice(s1, s2 + 1);
      const wrong2 = word.slice(s1 + 1, s2);
      const wrong3 = word.slice(0, s2);
      const { options, correctIndex } = shuffleWithCorrect(
        [`'${sliced}'`, `'${wrong1}'`, `'${wrong2}'`, `'${wrong3}'`],
        `'${sliced}'`
      );
      return {
        difficulty: 'beginner',
        question: `What does \`'${word}'[${s1}:${s2}]\` return in Python?`,
        options,
        correctIndex,
        explanation: `Python slicing \`[start:stop]\` is start-inclusive and stop-exclusive, extracting indices ${s1} through ${s2 - 1}: '${sliced}'.`,
      };
    },
  ],

  SQL: [
    () => {
      const totalUsers = randInt(18, 45);
      const matchedUsers = randInt(8, totalUsers - 4);
      const unmatched = totalUsers - matchedUsers;
      const { options, correctIndex } = shuffleWithCorrect(
        [
          `${totalUsers} rows (${unmatched} with NULL order columns)`,
          `${matchedUsers} rows`,
          `${unmatched} rows`,
          `${totalUsers + matchedUsers} rows`,
        ],
        `${totalUsers} rows (${unmatched} with NULL order columns)`
      );
      return {
        difficulty: 'beginner',
        question: `If \`customers\` has ${totalUsers} rows and only ${matchedUsers} of them appear in \`orders\`, what does \`SELECT * FROM customers c LEFT JOIN orders o ON c.id = o.customer_id\` return (assuming 1 order each for those ${matchedUsers})?`,
        options,
        correctIndex,
        explanation: `LEFT JOIN retains all ${totalUsers} customers; the ${unmatched} customers without matching orders appear with NULLs for order columns.`,
      };
    },
    () => {
      const scores = [
        randInt(92, 99),
        randInt(84, 90),
        randInt(70, 80),
      ];
      // tie on 2nd score
      const tied = [scores[0], scores[1], scores[1], scores[2]];
      const fn = pickRandom(['RANK', 'DENSE_RANK']);
      const ans = fn === 'RANK' ? '1, 2, 2, 4' : '1, 2, 2, 3';
      const { options, correctIndex } = shuffleWithCorrect(
        ['1, 2, 2, 4', '1, 2, 2, 3', '1, 2, 3, 4', '1, 1, 2, 3'],
        ans
      );
      return {
        difficulty: 'intermediate',
        question: `For ordered scores \`${tied.join(', ')}\`, what sequence does \`${fn}() OVER (ORDER BY score DESC)\` output?`,
        options,
        correctIndex,
        explanation:
          fn === 'RANK'
            ? '`RANK()` leaves a gap after ties, skipping 3 and assigning 4 to the fourth row (`1, 2, 2, 4`).'
            : '`DENSE_RANK()` assigns consecutive ranks without gaps after ties (`1, 2, 2, 3`).',
      };
    },
    () => {
      const threshold = randInt(3, 8) * 100;
      const clause = pickRandom(['WHERE', 'HAVING']);
      const isWhere = clause === 'WHERE';
      const ans = isWhere
        ? `Syntax/semantic error because aggregate SUM(amount) cannot be used in WHERE`
        : `Groups with summed amount exceeding ${threshold}`;
      const { options, correctIndex } = shuffleWithCorrect(
        [
          ans,
          isWhere
            ? `Returns only groups where SUM(amount) > ${threshold}`
            : `Filters individual raw rows before grouping`,
          `Automatically sorts descending by SUM(amount)`,
          `Replaces NULL amounts with ${threshold}`,
        ],
        ans
      );
      return {
        difficulty: 'intermediate',
        question: `What happens when running \`SELECT region, SUM(amount) FROM sales GROUP BY region ${clause} SUM(amount) > ${threshold}\`?`,
        options,
        correctIndex,
        explanation: isWhere
          ? 'WHERE runs before GROUP BY, so aggregate functions like SUM() are invalid inside WHERE; use HAVING instead.'
          : `HAVING executes after GROUP BY, returning only regions whose total sales exceed ${threshold}.`,
      };
    },
  ],

  JavaScript: [
    () => {
      const base = [randInt(2, 6), randInt(7, 12), randInt(13, 20), randInt(21, 30)];
      const cut = randInt(10, 18);
      const add = randInt(1, 5);
      const result = base.filter((n) => n > cut).map((n) => n + add);
      const correct = `[${result.join(', ')}]`;
      const wrong1 = `[${base.map((n) => n + add).join(', ')}]`;
      const wrong2 = `[${base.filter((n) => n <= cut).map((n) => n + add).join(', ')}]`;
      const wrong3 = `${result.length}`;
      const { options, correctIndex } = shuffleWithCorrect([correct, wrong1, wrong2, wrong3], correct);
      return {
        difficulty: 'beginner',
        question: `What is logged by \`console.log([${base.join(', ')}].filter(x => x > ${cut}).map(x => x + ${add}))\`?`,
        options,
        correctIndex,
        explanation: `\`filter(x => x > ${cut})\` keeps [${base.filter((n) => n > cut).join(', ')}], then \`map(x => x + ${add})\` produces ${correct}.`,
      };
    },
    () => {
      const a = randInt(10, 30);
      const b = randInt(40, 90);
      const c = randInt(2, 9);
      const label = pickRandom(['timeout', 'retries', 'limit']);
      const ans = String(0);
      const { options, correctIndex } = shuffleWithCorrect(
        ['0', String(b), String(c), 'undefined'],
        ans
      );
      return {
        difficulty: 'intermediate',
        question: `In JavaScript, if \`const cfg = { ${label}: 0 }\`, what does \`cfg.${label} ?? ${b}\` evaluate to compared to \`cfg.${label} || ${b}\`?`,
        options,
        correctIndex,
        explanation: `Nullish coalescing \`??\` only falls back on \`null\` or \`undefined\`, so \`0 ?? ${b}\` preserves \`0\` (unlike \`||\` which treats 0 as falsy).`,
      };
    },
    () => {
      const n1 = randInt(1, 4);
      const n2 = randInt(5, 9);
      const order = `start, end, micro, macro`;
      const { options, correctIndex } = shuffleWithCorrect(
        [
          `start, end, micro, macro`,
          `start, micro, macro, end`,
          `micro, start, end, macro`,
          `start, macro, micro, end`,
        ],
        order
      );
      return {
        difficulty: 'advanced',
        question: `What order prints from: \`console.log('start'); setTimeout(() => console.log('macro'), ${n1 * 0}); Promise.resolve().then(() => console.log('micro')); console.log('end');\`?`,
        options,
        correctIndex,
        explanation: `Synchronous logs ('start', 'end') run first, then the microtask queue ('micro') drains completely before the next macrotask timer ('macro' at delay ${n2 * 0}ms).`,
      };
    },
  ],

  TypeScript: [
    () => {
      const typeName = pickRandom(['UserProfile', 'OrderRecord', 'TaskPayload', 'MetricEvent']);
      const fields = pickRandom([
        ['id', 'email', 'role'],
        ['sku', 'price', 'stock'],
        ['title', 'owner', 'status'],
      ]);
      const util = pickRandom(['Partial', 'Pick', 'Omit', 'Readonly']);
      const mapping = {
        Partial: `Makes ${fields.join(', ')} all optional properties`,
        Pick: `Creates a type with only selected keys from ${typeName}`,
        Omit: `Creates a type removing specified keys from ${typeName}`,
        Readonly: `Prevents reassigning ${fields.join(', ')} after initialization`,
      };
      const ans = mapping[util];
      const { options, correctIndex } = shuffleWithCorrect(Object.values(mapping), ans);
      return {
        difficulty: 'intermediate',
        question: `In TypeScript, what does the utility type \`${util}<${typeName}>\` do for an interface containing \`{ ${fields[0]}: string; ${fields[1]}: string; ${fields[2]}: string }\`?`,
        options,
        correctIndex,
        explanation: `\`${util}<T>\` is a built-in mapped TypeScript utility: ${ans.toLowerCase()}.`,
      };
    },
  ],

  'Data Structures & Algorithms': [
    () => {
      const n = pickRandom([1024, 2048, 4096, 8192, 16384]);
      const steps = Math.round(Math.log2(n));
      const { options, correctIndex } = shuffleWithCorrect(
        [`~${steps} comparisons (O(log n))`, `~${n / 2} comparisons (O(n))`, `1 comparison (O(1))`, `~${steps * steps} comparisons`],
        `~${steps} comparisons (O(log n))`
      );
      return {
        difficulty: 'beginner',
        question: `At most how many comparisons does binary search need on a sorted array of ${n.toLocaleString()} items?`,
        options,
        correctIndex,
        explanation: `Binary search halves the search range each step: log2(${n}) = ${steps}, so ~${steps}–${steps + 1} comparisons suffice.`,
      };
    },
    () => {
      const struct = pickRandom(['Min-Heap insert', 'Hash Table average lookup', 'Balanced BST search', 'Merge Sort']);
      const map = {
        'Min-Heap insert': 'O(log n)',
        'Hash Table average lookup': 'O(1)',
        'Balanced BST search': 'O(log n)',
        'Merge Sort': 'O(n log n)',
      };
      const ans = map[struct];
      const { options, correctIndex } = shuffleWithCorrect(
        ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        ans
      );
      return {
        difficulty: 'intermediate',
        question: `What is the time complexity of **${struct}** on a collection of \`n\` items?`,
        options,
        correctIndex,
        explanation: `${struct} runs in ${ans} time complexity.`,
      };
    },
  ],

  'Statistics & A/B Testing': [
    () => {
      const pVal = pickRandom([0.012, 0.028, 0.074, 0.142]);
      const alpha = 0.05;
      const reject = pVal < alpha;
      const ans = reject
        ? `Reject the null hypothesis — result is statistically significant at alpha = 0.05`
        : `Fail to reject the null hypothesis — insufficient evidence at alpha = 0.05`;
      const { options, correctIndex } = shuffleWithCorrect(
        [
          `Reject the null hypothesis — result is statistically significant at alpha = 0.05`,
          `Fail to reject the null hypothesis — insufficient evidence at alpha = 0.05`,
          `Proves the variant causes a 100% conversion lift`,
          `Means the test sample size was zero`,
        ],
        ans
      );
      return {
        difficulty: 'intermediate',
        question: `In an A/B test with significance level \`alpha = 0.05\`, your two-sided p-value is \`${pVal}\`. What is the correct decision?`,
        options,
        correctIndex,
        explanation: reject
          ? `Because p (${pVal}) < alpha (0.05), we reject the null hypothesis of zero difference.`
          : `Because p (${pVal}) >= alpha (0.05), we fail to reject the null hypothesis.`,
      };
    },
  ],

  'Pandas & NumPy': [
    () => {
      const rows = randInt(3, 8);
      const cols = randInt(2, 5);
      const shape = `(${rows}, ${cols})`;
      const { options, correctIndex } = shuffleWithCorrect(
        [shape, `(${cols}, ${rows})`, `(${rows + 1}, ${cols})`, `${rows * cols}`],
        shape
      );
      return {
        difficulty: 'beginner',
        question: `In NumPy, adding a vector of shape \`(${cols},)\` to a 2D array \`M\` of shape \`(${rows}, ${cols})\` succeeds via broadcasting and produces shape:`,
        options,
        correctIndex,
        explanation: `Trailing dimension ${cols} aligns across both arrays, so NumPy broadcasts the 1D vector across all ${rows} rows producing shape ${shape}.`,
      };
    },
  ],

  'REST APIs': [
    () => {
      const scenario = pickRandom([
        { case: 'valid request missing required authentication token', code: '401 Unauthorized' },
        { case: 'authenticated user lacks permission for an admin endpoint', code: '403 Forbidden' },
        { case: 'POST creates a brand-new resource cleanly', code: '201 Created' },
        { case: 'client exceeded API rate limit', code: '429 Too Many Requests' },
        { case: 'POST conflicts with an existing unique email', code: '409 Conflict' },
      ]);
      const allCodes = [
        '401 Unauthorized',
        '403 Forbidden',
        '201 Created',
        '429 Too Many Requests',
        '409 Conflict',
      ];
      const distractors = allCodes.filter((c) => c !== scenario.code).slice(0, 3);
      const { options, correctIndex } = shuffleWithCorrect([scenario.code, ...distractors], scenario.code);
      return {
        difficulty: 'beginner',
        question: `Which HTTP status code best matches a REST API response when: **${scenario.case}**?`,
        options,
        correctIndex,
        explanation: `${scenario.code} is the standard HTTP semantic status code when ${scenario.case}.`,
      };
    },
  ],

  'HTML & CSS': [
    () => {
      const ids = randInt(0, 1);
      const cls = randInt(1, 3);
      const el = randInt(1, 2);
      const selector = `${ids ? '#app ' : ''}${Array.from({ length: cls }, (_, i) => `.box${i + 1}`).join('')} ${Array.from({ length: el }, () => 'div').join(' ')}`.trim();
      const spec = `(${ids}, ${cls}, ${el})`;
      const { options, correctIndex } = shuffleWithCorrect(
        [spec, `(${cls}, ${ids}, ${el})`, `(0, ${cls + ids}, ${el})`, `(${ids}, ${el}, ${cls})`],
        spec
      );
      return {
        difficulty: 'intermediate',
        question: `What is the CSS specificity tuple \`(IDs, Classes/Attrs, Elements)\` of selector \`${selector}\`?`,
        options,
        correctIndex,
        explanation: `Count ${ids} ID selector(s), ${cls} class selector(s), and ${el} element selector(s) -> ${spec}.`,
      };
    },
  ],
};

// Broad conceptual variation templates for any skill not in SKILL_GENERATORS (always produces unique IDs & non-repeated wording)
const FALLBACK_CONCEPT_STEMS = [
  (skill) => ({
    difficulty: 'intermediate',
    question: `When applying **${skill}** in a production engineering workflow, which practice best reduces regressions?`,
    options: [
      `Write automated checks/validation around core ${skill} boundaries before merging`,
      `Skip error handling to improve nominal throughput`,
      `Hardcode environment secrets directly inside ${skill} source files`,
      `Avoid version control when updating ${skill} configurations`,
    ],
    correctIndex: 0,
    explanation: `Validating edge cases and automating checks around ${skill} components prevents silent regressions in production.`,
  }),
  (skill) => ({
    difficulty: 'intermediate',
    question: `Which signal most strongly indicates a bottleneck or gap in a team's **${skill}** implementation?`,
    options: [
      `Consistent observability metrics and repeatable test coverage`,
      `Recurring silent failures, unvalidated inputs, and lack of measurable latency/error budgets`,
      `Clear separation between configuration and runtime code`,
      `Documented rollback procedures`,
    ],
    correctIndex: 1,
    explanation: `Silent errors, unvalidated inputs, and missing observability reveal fragile ${skill} architecture.`,
  }),
];

export function generateDynamicQuestionsForSkills({
  targetSkills = [],
  difficulty = 'intermediate',
  count = 4,
  excludePrompts = new Set(),
}) {
  const generated = [];
  const localSeen = new Set(excludePrompts);
  const skillsList = targetSkills.length > 0 ? targetSkills : ['Python', 'SQL', 'JavaScript'];

  let attempts = 0;
  const maxAttempts = count * 18;

  while (generated.length < count && attempts < maxAttempts) {
    const skillName = skillsList[attempts % skillsList.length];
    const canonical = normalizeSkillEntry(skillName)?.name || skillName;
    attempts += 1;

    // Look for exact or matched generator key
    const genKey = Object.keys(SKILL_GENERATORS).find((k) => skillsMatch(k, canonical));
    let candidate = null;

    if (genKey) {
      const fns = SKILL_GENERATORS[genKey];
      const fn = fns[attempts % fns.length];
      candidate = fn();
    } else {
      const stemFn = FALLBACK_CONCEPT_STEMS[attempts % FALLBACK_CONCEPT_STEMS.length];
      candidate = stemFn(canonical);
    }

    if (!candidate || candidate.correctIndex < 0) continue;
    const norm = normalizePrompt(candidate.question);
    if (localSeen.has(norm)) continue;

    localSeen.add(norm);
    generated.push({
      id: makeDynamicId('dynq'),
      skill: canonical,
      difficulty: candidate.difficulty || difficulty,
      question: candidate.question,
      options: candidate.options,
      correctIndex: candidate.correctIndex,
      explanation: candidate.explanation,
      isDynamic: true,
    });
  }

  return generated;
}
