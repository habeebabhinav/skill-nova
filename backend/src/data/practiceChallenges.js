// Non-repeatable hands-on coding challenges tagged by skill & compiler language

export const PRACTICE_CHALLENGES = [
  {
    id: 'chal-py-two-sum',
    title: 'Two-Sum Pair Indices',
    skill: 'Data Structures & Algorithms',
    language: 'python',
    difficulty: 'beginner',
    prompt: 'Write `two_sum(nums, target)` that returns the `[i, j]` indices of two numbers adding up to `target` in O(n) time, and print `two_sum([2, 7, 11, 15], 9)` and `two_sum([3, 2, 4], 6)`.',
    starterCode: `def two_sum(nums, target):
    seen = {}
    # Store seen value -> index to find complement in O(n)
    return []

print(two_sum([2, 7, 11, 15], 9))
print(two_sum([3, 2, 4], 6))`,
    expectedOutputIncludes: '[0, 1]',
    solutionCode: `def two_sum(nums, target):
    seen = {}
    for i, val in enumerate(nums):
        comp = target - val
        if comp in seen:
            return [seen[comp], i]
        seen[val] = i
    return []

print(two_sum([2, 7, 11, 15], 9))
print(two_sum([3, 2, 4], 6))`,
  },
  {
    id: 'chal-py-dedup-metrics',
    title: 'Clean & Aggregate Order Revenue',
    skill: 'Python',
    language: 'python',
    difficulty: 'beginner',
    prompt: 'Given raw transactions `(order_id, amount)` with duplicates and negative refunds, ignore duplicates by `order_id` and negative amounts, then print the clean total rounded to 2 decimals.',
    starterCode: `raw = [
    ("o1", 45.5),
    ("o2", -10.0),
    ("o1", 45.5),
    ("o3", 120.25),
]
# Deduplicate by order_id and sum positive amounts cleanly
total = 0.0
print(f"Clean total: {total:.2f}")`,
    expectedOutputIncludes: '165.75',
    solutionCode: `raw = [
    ("o1", 45.5),
    ("o2", -10.0),
    ("o1", 45.5),
    ("o3", 120.25),
]
seen = {}
for oid, amt in raw:
    if amt > 0 and oid not in seen:
        seen[oid] = amt
total = sum(seen.values())
print(f"Clean total: {total:.2f}")`,
  },
  {
    id: 'chal-py-char-freq',
    title: 'Top Word Frequency Counter',
    skill: 'Python',
    language: 'python',
    difficulty: 'intermediate',
    prompt: 'Count case-insensitive word frequencies in `text`, ignoring punctuation, and print the top 2 `(word, count)` pairs sorted descending.',
    starterCode: `from collections import Counter
import re

text = "Skill Nova builds skill gaps into skill readiness!"
# Tokenize words lowercase and print top 2
print([])`,
    expectedOutputIncludes: "('skill', 3)",
    solutionCode: `from collections import Counter
import re

text = "Skill Nova builds skill gaps into skill readiness!"
words = re.findall(r"[a-z]+", text.lower())
print(Counter(words).most_common(2))`,
  },
  {
    id: 'chal-py-ab-zscore',
    title: 'A/B Conversion Lift Calculator',
    skill: 'Statistics & A/B Testing',
    language: 'python',
    difficulty: 'intermediate',
    prompt: 'Compute control conversion rate (`120 / 2000`), variant rate (`156 / 2000`), and relative lift percentage printed to 1 decimal place.',
    starterCode: `ctrl_conv, ctrl_n = 120, 2000
var_conv, var_n = 156, 2000
# Compute ctrl_rate, var_rate, and relative_lift_pct
print("Lift: 0.0%")`,
    expectedOutputIncludes: '30.0%',
    solutionCode: `ctrl_conv, ctrl_n = 120, 2000
var_conv, var_n = 156, 2000
ctrl_rate = ctrl_conv / ctrl_n
var_rate = var_conv / var_n
lift = ((var_rate - ctrl_rate) / ctrl_rate) * 100
print(f"Control: {ctrl_rate:.3f}, Variant: {var_rate:.3f}, Lift: {lift:.1f}%")`,
  },
  {
    id: 'chal-sql-customer-spend',
    title: 'Customer Spend with LEFT JOIN & COALESCE',
    skill: 'SQL',
    language: 'sql',
    difficulty: 'beginner',
    prompt: 'Query all `users` with their completed order count and total spend (`COALESCE(SUM(o.amount), 0)`), keeping users with zero completed orders and sorting highest spend first.',
    starterCode: `SELECT
  u.name,
  COUNT(o.id) AS completed_orders,
  COALESCE(SUM(o.amount), 0) AS total_spend
FROM users u
LEFT JOIN orders o ON u.id = o.user_id AND o.status = 'completed'
GROUP BY u.name
ORDER BY total_spend DESC;`,
    expectedOutputIncludes: 'Ananya Iyer',
    solutionCode: `SELECT
  u.name,
  COUNT(o.id) AS completed_orders,
  COALESCE(SUM(o.amount), 0) AS total_spend
FROM users u
LEFT JOIN orders o ON u.id = o.user_id AND o.status = 'completed'
GROUP BY u.name
ORDER BY total_spend DESC;`,
  },
  {
    id: 'chal-sql-category-having',
    title: 'Filter Revenue Buckets Using HAVING',
    skill: 'SQL',
    language: 'sql',
    difficulty: 'intermediate',
    prompt: 'Join `orders` with `products`, keep only `completed` orders, group by `p.category`, and return categories with `SUM(o.amount) > 100`.',
    starterCode: `SELECT
  p.category,
  COUNT(o.id) AS order_count,
  SUM(o.amount) AS revenue
FROM orders o
INNER JOIN products p ON o.product_id = p.id
WHERE o.status = 'completed'
GROUP BY p.category
HAVING SUM(o.amount) > 100
ORDER BY revenue DESC;`,
    expectedOutputIncludes: 'Data',
    solutionCode: `SELECT
  p.category,
  COUNT(o.id) AS order_count,
  SUM(o.amount) AS revenue
FROM orders o
INNER JOIN products p ON o.product_id = p.id
WHERE o.status = 'completed'
GROUP BY p.category
HAVING SUM(o.amount) > 100
ORDER BY revenue DESC;`,
  },
  {
    id: 'chal-sql-custom-table',
    title: 'Create & Query a Sprint Metrics Table',
    skill: 'SQL',
    language: 'sql',
    difficulty: 'intermediate',
    prompt: 'Create a temporary `sprint_tasks` table, insert 3 tasks with `owner` & `points`, and query total story points per owner.',
    starterCode: `CREATE TABLE sprint_tasks (id INT, owner TEXT, points INT);
INSERT INTO sprint_tasks (id, owner, points) VALUES
  (1, 'Aarav', 5),
  (2, 'Maya', 8),
  (3, 'Aarav', 3);

SELECT owner, SUM(points) AS total_points
FROM sprint_tasks
GROUP BY owner
ORDER BY total_points DESC;`,
    expectedOutputIncludes: 'Aarav',
    solutionCode: `CREATE TABLE sprint_tasks (id INT, owner TEXT, points INT);
INSERT INTO sprint_tasks (id, owner, points) VALUES
  (1, 'Aarav', 5),
  (2, 'Maya', 8),
  (3, 'Aarav', 3);

SELECT owner, SUM(points) AS total_points
FROM sprint_tasks
GROUP BY owner
ORDER BY total_points DESC;`,
  },
  {
    id: 'chal-js-group-by',
    title: 'Group Array Records by Category',
    skill: 'JavaScript',
    language: 'javascript',
    difficulty: 'beginner',
    prompt: 'Write `groupTotals(items)` using `reduce` so `{ category, amount }[]` aggregates into total amount per category, and log the JSON output.',
    starterCode: `const expenses = [
  { category: 'Cloud', amount: 45 },
  { category: 'Auth', amount: 15 },
  { category: 'Cloud', amount: 30 },
];

function groupTotals(items) {
  // Use Array.prototype.reduce cleanly
  return {};
}

console.log(JSON.stringify(groupTotals(expenses)));`,
    expectedOutputIncludes: '"Cloud":75',
    solutionCode: `const expenses = [
  { category: 'Cloud', amount: 45 },
  { category: 'Auth', amount: 15 },
  { category: 'Cloud', amount: 30 },
];

function groupTotals(items) {
  return items.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + item.amount;
    return acc;
  }, {});
}

console.log(JSON.stringify(groupTotals(expenses)));`,
  },
  {
    id: 'chal-js-debounce-order',
    title: 'Merge Deduplicated Skills & Sort Scores',
    skill: 'JavaScript',
    language: 'javascript',
    difficulty: 'intermediate',
    prompt: 'Given two skill arrays with overlapping names, keep the highest `score` per skill and print the sorted array descending by score.',
    starterCode: `const a = [{ name: 'SQL', score: 60 }, { name: 'React', score: 75 }];
const b = [{ name: 'SQL', score: 82 }, { name: 'Docker', score: 50 }];

// Merge keeping max score per skill name
console.log(JSON.stringify([]));`,
    expectedOutputIncludes: '"score":82',
    solutionCode: `const a = [{ name: 'SQL', score: 60 }, { name: 'React', score: 75 }];
const b = [{ name: 'SQL', score: 82 }, { name: 'Docker', score: 50 }];

const map = new Map();
for (const item of [...a, ...b]) {
  const prev = map.get(item.name);
  if (!prev || item.score > prev.score) map.set(item.name, item);
}
const merged = [...map.values()].sort((x, y) => y.score - x.score);
console.log(JSON.stringify(merged));`,
  },
  {
    id: 'chal-ts-typed-pipeline',
    title: 'Typed Readiness Delta Analyzer',
    skill: 'TypeScript',
    language: 'typescript',
    difficulty: 'intermediate',
    prompt: 'Define an interface `SkillMetric { name: string; current: number; target: number }`, compute average gap across weak skills (`current < target`), and print the result.',
    starterCode: `interface SkillMetric {
  name: string;
  current: number;
  target: number;
}

const metrics: SkillMetric[] = [
  { name: 'TypeScript', current: 65, target: 85 },
  { name: 'React', current: 88, target: 85 },
  { name: 'REST APIs', current: 70, target: 80 },
];

// Compute gap count and average gap for skills below target
console.log('Total gaps:', 0);`,
    expectedOutputIncludes: '15',
    solutionCode: `interface SkillMetric {
  name: string;
  current: number;
  target: number;
}

const metrics: SkillMetric[] = [
  { name: 'TypeScript', current: 65, target: 85 },
  { name: 'React', current: 88, target: 85 },
  { name: 'REST APIs', current: 70, target: 80 },
];

const gaps = metrics.filter((m) => m.current < m.target);
const avgGap = gaps.reduce((s, m) => s + (m.target - m.current), 0) / gaps.length;
console.log(\`Gaps: \${gaps.length}, Avg Gap: \${avgGap}\`);`,
  },
  {
    id: 'chal-html-pricing-card',
    title: 'Interactive Skill Card Component',
    skill: 'HTML & CSS',
    language: 'html',
    difficulty: 'beginner',
    prompt: 'Build a responsive Skill Nova progress card with CSS flexbox/gradient bar and an interactive JS button that boosts mastery by +10% live in the preview.',
    starterCode: `<style>
  body { font-family: system-ui, sans-serif; padding: 24px; background: #f8fafc; margin: 0; }
  .card { max-width: 380px; background: white; border-radius: 16px; padding: 20px; box-shadow: 0 10px 25px rgba(15,23,42,0.08); border: 1px solid #e2e8f0; }
  .bar-bg { height: 10px; background: #e2e8f0; border-radius: 999px; overflow: hidden; margin: 12px 0; }
  .bar-fill { height: 100%; background: linear-gradient(90deg, #2563eb, #7c3aed); transition: width 0.3s; }
  button { background: #4f46e5; color: white; border: 0; padding: 8px 14px; border-radius: 10px; font-weight: 600; cursor: pointer; }
</style>

<div class="card">
  <h2 style="margin:0 0 4px;">React Mastery</h2>
  <p style="margin:0;color:#64748b;font-size:13px;">Interactive Preview Component</p>
  <div class="bar-bg"><div id="fill" class="bar-fill" style="width: 60%"></div></div>
  <div style="display:flex;justify-content:space-between;align-items:center;">
    <strong id="pct">60%</strong>
    <button onclick="boost()">+10% Boost</button>
  </div>
</div>

<script>
  let pct = 60;
  function boost() {
    pct = Math.min(100, pct + 10);
    document.getElementById('pct').textContent = pct + '%';
    document.getElementById('fill').style.width = pct + '%';
    console.log('Boosted mastery to', pct + '%');
  }
</script>`,
    expectedOutputIncludes: '',
    solutionCode: '',
  },
  {
    id: 'chal-c-pointer-swap',
    title: 'Pointer Swap & Array Average in C',
    skill: 'Data Structures & Algorithms',
    language: 'c',
    difficulty: 'beginner',
    prompt: 'Implement `void swap(int *a, int *b)` using pointers to reverse `{10, 20, 30, 40}` in-place and print the reversed array.',
    starterCode: `#include <stdio.h>

void swap(int *a, int *b) {
    // Swap values via pointers
}

int main(void) {
    int arr[] = {10, 20, 30, 40};
    int n = 4;
    for (int i = 0; i < n / 2; i++) {
        swap(&arr[i], &arr[n - 1 - i]);
    }
    for (int i = 0; i < n; i++) {
        printf("%d ", arr[i]);
    }
    printf("\\n");
    return 0;
}`,
    expectedOutputIncludes: '40 30 20 10',
    solutionCode: `#include <stdio.h>

void swap(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

int main(void) {
    int arr[] = {10, 20, 30, 40};
    int n = 4;
    for (int i = 0; i < n / 2; i++) {
        swap(&arr[i], &arr[n - 1 - i]);
    }
    for (int i = 0; i < n; i++) {
        printf("%d ", arr[i]);
    }
    printf("\\n");
    return 0;
}`,
  },
  {
    id: 'chal-c-factorial-recursion',
    title: 'Recursive Factorial & Fibonacci in C',
    skill: 'Data Structures & Algorithms',
    language: 'c',
    difficulty: 'intermediate',
    prompt: 'Complete recursive functions `fact(int n)` and `fib(int n)` in C and print `fact(6) = 720` and `fib(7) = 13`.',
    starterCode: `#include <stdio.h>

int fact(int n) {
    if (n <= 1) return 1;
    return 0; // Replace with recursive step
}

int fib(int n) {
    if (n <= 1) return n;
    return 0; // Replace with recursive step
}

int main(void) {
    printf("fact(6) = %d\\n", fact(6));
    printf("fib(7) = %d\\n", fib(7));
    return 0;
}`,
    expectedOutputIncludes: '720',
    solutionCode: `#include <stdio.h>

int fact(int n) {
    if (n <= 1) return 1;
    return n * fact(n - 1);
}

int fib(int n) {
    if (n <= 1) return n;
    return fib(n - 1) + fib(n - 2);
}

int main(void) {
    printf("fact(6) = %d\\n", fact(6));
    printf("fib(7) = %d\\n", fib(7));
    return 0;
}`,
  },
];

export function buildPracticeCatalogWithProgress({ progressDocs = [] }) {
  const solvedSet = new Set(
    progressDocs.filter((p) => p.solved).map((p) => p.challengeId)
  );
  const seenSet = new Set(progressDocs.map((p) => p.challengeId));

  return PRACTICE_CHALLENGES.map((ch) => ({
    ...ch,
    solved: solvedSet.has(ch.id),
    seen: seenSet.has(ch.id),
  }));
}
