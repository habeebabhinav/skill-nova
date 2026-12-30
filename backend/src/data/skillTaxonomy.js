// Canonical skill taxonomy & alias resolver used across resume parsing, gap detection, quizzes & projects

export const SKILL_TAXONOMY = [
  // Core Languages
  { name: 'Python', category: 'Core Languages', aliases: ['py', 'python3', 'python 3'] },
  { name: 'JavaScript', category: 'Core Languages', aliases: ['js', 'ecmascript', 'es6', 'es2022', 'vanilla js'] },
  { name: 'TypeScript', category: 'Core Languages', aliases: ['ts'] },
  { name: 'SQL', category: 'Databases & Data', aliases: ['mysql', 'sqlite', 't-sql', 'pl/sql', 'structured query language', 'sql queries'] },
  { name: 'Java', category: 'Core Languages', aliases: ['java 17', 'java 11', 'core java', 'jdk'] },
  { name: 'C++', category: 'Core Languages', aliases: ['cpp', 'c/c++'] },
  { name: 'Go', category: 'Core Languages', aliases: ['golang'] },
  { name: 'HTML & CSS', category: 'Frontend & UI', aliases: ['html', 'html5', 'css', 'css3', 'scss', 'sass', 'flexbox', 'css grid'] },

  // Frontend
  { name: 'React', category: 'Frontend & UI', aliases: ['react.js', 'reactjs', 'react 18', 'react 19', 'hooks'] },
  { name: 'Next.js', category: 'Frontend & UI', aliases: ['nextjs', 'next'] },
  { name: 'Tailwind CSS', category: 'Frontend & UI', aliases: ['tailwind', 'tailwindcss'] },
  { name: 'Redux / State Management', category: 'Frontend & UI', aliases: ['redux', 'zustand', 'context api', 'react query', 'tanstack query'] },
  { name: 'Responsive UI & Accessibility', category: 'Frontend & UI', aliases: ['responsive design', 'accessibility', 'a11y', 'wcag', 'ui/ux'] },

  // Backend & APIs
  { name: 'Node.js & Express', category: 'Backend & APIs', aliases: ['node', 'nodejs', 'node.js', 'express', 'expressjs', 'express.js', 'nestjs'] },
  { name: 'FastAPI / Django', category: 'Backend & APIs', aliases: ['fastapi', 'fast api', 'django', 'flask', 'django rest framework', 'drf'] },
  { name: 'REST APIs', category: 'Backend & APIs', aliases: ['rest', 'restful', 'rest api', 'api design', 'openapi', 'swagger', 'graphql'] },
  { name: 'Authentication & Security', category: 'Backend & APIs', aliases: ['jwt', 'oauth', 'oauth2', 'auth', 'rbac', 'owasp', 'security', 'bcrypt', 'firebase auth'] },
  { name: 'Async & Concurrency', category: 'Backend & APIs', aliases: ['asyncio', 'async/await', 'multithreading', 'multiprocessing', 'celery', 'redis queues'] },

  // Databases & Data
  { name: 'PostgreSQL', category: 'Databases & Data', aliases: ['postgres', 'psql', 'pg'] },
  { name: 'MongoDB', category: 'Databases & Data', aliases: ['mongo', 'mongoose', 'nosql', 'atlas'] },
  { name: 'Redis / Caching', category: 'Databases & Data', aliases: ['redis', 'memcached', 'caching'] },
  { name: 'Database Design & ORM', category: 'Databases & Data', aliases: ['sqlalchemy', 'prisma', 'typeorm', 'schema design', 'indexing', 'normalization'] },

  // Data Analytics & BI
  { name: 'Pandas & NumPy', category: 'Data Analytics & BI', aliases: ['pandas', 'numpy', 'dataframes', 'scipy'] },
  { name: 'Data Visualization', category: 'Data Analytics & BI', aliases: ['matplotlib', 'seaborn', 'plotly', 'charts', 'storytelling', 'dashboarding'] },
  { name: 'Power BI / Tableau', category: 'Data Analytics & BI', aliases: ['power bi', 'powerbi', 'tableau', 'looker', 'looker studio', 'bi tools'] },
  { name: 'Excel & Spreadsheets', category: 'Data Analytics & BI', aliases: ['excel', 'microsoft excel', 'google sheets', 'pivot tables', 'vlookup', 'xlookup'] },
  { name: 'Statistics & A/B Testing', category: 'Data Analytics & BI', aliases: ['statistics', 'probability', 'hypothesis testing', 'a/b testing', 'ab testing', 'regression', 'inferential statistics'] },
  { name: 'Data Cleaning & ETL', category: 'Data Analytics & BI', aliases: ['data cleaning', 'data wrangling', 'etl', 'elt', 'dbt', 'airflow', 'data pipelines'] },

  // AI & ML
  { name: 'Machine Learning', category: 'AI & ML', aliases: ['ml', 'scikit-learn', 'sklearn', 'xgboost', 'supervised learning', 'classification', 'feature engineering'] },
  { name: 'Deep Learning / PyTorch', category: 'AI & ML', aliases: ['pytorch', 'tensorflow', 'keras', 'deep learning', 'neural networks', 'transformers', 'huggingface'] },
  { name: 'LLMs & Prompt Engineering', category: 'AI & ML', aliases: ['llm', 'llms', 'openai', 'gemini', 'prompt engineering', 'langchain', 'llamaindex', 'generative ai', 'genai'] },
  { name: 'RAG & Vector Databases', category: 'AI & ML', aliases: ['rag', 'retrieval augmented generation', 'pinecone', 'chromadb', 'faiss', 'weaviate', 'pgvector', 'embeddings', 'vector database'] },
  { name: 'MLOps & Model Evaluation', category: 'AI & ML', aliases: ['mlops', 'mlflow', 'weights & biases', 'model evaluation', 'model deployment', 'fine-tuning', 'evals'] },
  { name: 'NLP & Text Processing', category: 'AI & ML', aliases: ['nlp', 'spacy', 'nltk', 'tokenization', 'sentiment analysis'] },

  // CS & Engineering Practices
  { name: 'Data Structures & Algorithms', category: 'CS & Engineering', aliases: ['dsa', 'data structures', 'algorithms', 'leetcode', 'problem solving', 'trees', 'graphs', 'dynamic programming'] },
  { name: 'OOP & Design Patterns', category: 'CS & Engineering', aliases: ['oop', 'object oriented programming', 'solid', 'design patterns', 'clean architecture'] },
  { name: 'System Design', category: 'CS & Engineering', aliases: ['system design', 'distributed systems', 'microservices', 'load balancing', 'scalability', 'message queues', 'kafka'] },
  { name: 'Git & GitHub', category: 'CS & Engineering', aliases: ['git', 'github', 'gitlab', 'version control', 'pull requests'] },
  { name: 'Testing & Debugging', category: 'CS & Engineering', aliases: ['pytest', 'jest', 'vitest', 'unit testing', 'integration testing', 'tdd', 'playwright', 'cypress', 'debugging'] },
  { name: 'Docker & CI/CD', category: 'Cloud & DevOps', aliases: ['docker', 'containers', 'kubernetes', 'k8s', 'ci/cd', 'github actions', 'jenkins', 'devops'] },
  { name: 'Cloud Platforms (AWS/GCP)', category: 'Cloud & DevOps', aliases: ['aws', 'gcp', 'google cloud', 'azure', 's3', 'ec2', 'cloud run', 'lambda', 'vercel', 'render'] },
  { name: 'Linux & Shell Scripting', category: 'Cloud & DevOps', aliases: ['linux', 'bash', 'shell', 'cli', 'ubuntu'] },
];

const aliasLookup = new Map();
const canonicalLookup = new Map();

for (const entry of SKILL_TAXONOMY) {
  const canonicalLower = entry.name.toLowerCase();
  canonicalLookup.set(canonicalLower, entry);
  aliasLookup.set(canonicalLower, entry);
  for (const alias of entry.aliases) {
    aliasLookup.set(alias.toLowerCase(), entry);
  }
}

export function normalizeSkillEntry(rawName) {
  if (!rawName || typeof rawName !== 'string') return null;
  const cleaned = rawName.trim().replace(/\s+/g, ' ');
  if (!cleaned) return null;
  const key = cleaned.toLowerCase();

  if (aliasLookup.has(key)) {
    return aliasLookup.get(key);
  }

  for (const [alias, entry] of aliasLookup.entries()) {
    if (alias.length >= 3 && (key === alias || key.includes(alias))) {
      return entry;
    }
  }

  return {
    name: cleaned,
    category: 'Additional Skills',
    aliases: [],
  };
}

export function skillsMatch(skillA, skillB, aliasesB = []) {
  const normA = normalizeSkillEntry(skillA)?.name.toLowerCase() || String(skillA).toLowerCase().trim();
  const normB = normalizeSkillEntry(skillB)?.name.toLowerCase() || String(skillB).toLowerCase().trim();
  if (normA === normB) return true;
  const lowerA = String(skillA).toLowerCase().trim();
  for (const alias of aliasesB) {
    const aNorm = normalizeSkillEntry(alias)?.name.toLowerCase() || alias.toLowerCase().trim();
    if (normA === aNorm || lowerA === alias.toLowerCase().trim()) return true;
  }
  return false;
}
