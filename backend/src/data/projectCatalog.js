// Practical portfolio projects mapped to target careers and missing skills

export const PROJECT_CATALOG = [
  // DATA ANALYST PROJECTS
  {
    id: 'proj-da-ecommerce-sql',
    title: 'E-Commerce Funnel, Cohort Retention & Revenue SQL Analytics',
    careerIds: ['data-analyst'],
    difficulty: 'Beginner',
    estimatedHours: 12,
    description:
      'Analyze 100k+ simulated e-commerce orders and clickstream sessions using advanced SQL (CTEs, window functions) and build an executive retention & cohort dashboard.',
    requiredTechnologies: ['SQL', 'PostgreSQL', 'Power BI / Tableau', 'Excel & Spreadsheets'],
    targetSkills: ['SQL', 'Power BI / Tableau', 'Excel & Spreadsheets', 'Data Visualization'],
    learningOutcomes: [
      'Write production-grade CTEs and window functions (`LAG`, `RANK`, `SUM OVER`) for cohort retention',
      'Identify checkout drop-off stages and calculate customer lifetime value (LTV)',
      'Deliver an interactive KPI dashboard answering executive product questions',
    ],
    milestones: [
      'Design normalized orders, users, and sessions SQL queries',
      'Compute monthly cohort retention and funnel conversion rates',
      'Build interactive regional & category revenue visuals with drill-downs',
    ],
  },
  {
    id: 'proj-da-ab-testing-python',
    title: 'Product Pricing A/B Test & Customer Churn Insights Engine',
    careerIds: ['data-analyst', 'ai-engineer'],
    difficulty: 'Intermediate',
    estimatedHours: 16,
    description:
      'Clean messy subscription telemetry in Python/Pandas, run rigorous hypothesis testing (t-test, chi-square, power analysis), and publish actionable churn recommendations.',
    requiredTechnologies: ['Python', 'Pandas & NumPy', 'Statistics & A/B Testing', 'Data Cleaning & ETL', 'Data Visualization'],
    targetSkills: ['Python', 'Pandas & NumPy', 'Statistics & A/B Testing', 'Data Cleaning & ETL', 'Data Visualization'],
    learningOutcomes: [
      'Handle missing values, duplicate events, and timestamp anomalies cleanly in Pandas',
      'Calculate sample sizes, confidence intervals, and p-values to guard against peeking bias',
      'Present experiment ROI and segmented user behavior clearly with Seaborn/Plotly',
    ],
    milestones: [
      'Build reproducible data cleaning notebook for raw subscription CSVs',
      'Execute statistical significance & segment lift tests across cohorts',
      'Summarize business recommendation memo with clear error bars and visuals',
    ],
  },
  {
    id: 'proj-da-automated-etl',
    title: 'Automated Retail Demand & KPI Pipeline with Predictive Churn Baseline',
    careerIds: ['data-analyst', 'python-developer'],
    difficulty: 'Advanced',
    estimatedHours: 20,
    description:
      'Build an idempotent Python + SQL ETL workflow ingesting daily sales feeds, validating schema quality, and training a logistic regression churn flagger.',
    requiredTechnologies: ['Python', 'SQL', 'Data Cleaning & ETL', 'Machine Learning', 'Git & GitHub'],
    targetSkills: ['Data Cleaning & ETL', 'Machine Learning', 'SQL', 'Git & GitHub', 'Python'],
    learningOutcomes: [
      'Automate schema checks, outlier alerts, and incremental SQL upserts',
      'Train and evaluate an interpretable churn baseline with scikit-learn',
      'Version pipeline scripts cleanly with Git and documentation',
    ],
    milestones: [
      'Implement idempotent ingestion & data validation checks',
      'Create clean analytical warehouse tables via SQL',
      'Train baseline scikit-learn model and export weekly risk scores',
    ],
  },

  // FULL STACK DEVELOPER PROJECTS
  {
    id: 'proj-fs-saas-tracker',
    title: 'Team Sprint & Issue Tracker SaaS with Role-Based Auth',
    careerIds: ['full-stack-developer', 'software-developer'],
    difficulty: 'Intermediate',
    estimatedHours: 22,
    description:
      'Build a responsive Kanban & sprint analytics workspace featuring JWT authentication, role-based permissions, optimistic React state updates, and PostgreSQL persistence.',
    requiredTechnologies: ['React', 'TypeScript', 'Node.js & Express', 'PostgreSQL', 'Authentication & Security', 'REST APIs'],
    targetSkills: ['React', 'TypeScript', 'Node.js & Express', 'SQL', 'Authentication & Security', 'REST APIs'],
    learningOutcomes: [
      'Architect clean REST endpoints with input validation and role-based access checks',
      'Build accessible drag/filter React interfaces styled with Tailwind CSS',
      'Eliminate IDOR vulnerabilities with strict server-side ownership guards',
    ],
    milestones: [
      'Design SQL user/workspace/ticket schema and JWT auth flow',
      'Implement REST API with filtering, pagination, and error contracts',
      'Build React + TypeScript Kanban board with responsive mobile layout',
    ],
  },
  {
    id: 'proj-fs-realtime-collab',
    title: 'Cloud-Deployed Developer Portfolio & API Hub with CI/CD',
    careerIds: ['full-stack-developer'],
    difficulty: 'Beginner',
    estimatedHours: 14,
    description:
      'Create an accessible React + Tailwind web application backed by Node.js + MongoDB, complete with automated Vitest integration tests and Dockerized GitHub Actions CI.',
    requiredTechnologies: ['React', 'HTML & CSS', 'JavaScript', 'Node.js & Express', 'MongoDB', 'Testing & Debugging', 'Docker & CI/CD'],
    targetSkills: ['HTML & CSS', 'JavaScript', 'React', 'MongoDB', 'Testing & Debugging', 'Docker & CI/CD', 'Git & GitHub'],
    learningOutcomes: [
      'Apply semantic HTML, responsive CSS Grid/Flexbox, and WCAG contrast standards',
      'Model MongoDB documents and aggregation stats cleanly',
      'Ship a multi-stage Dockerfile tested automatically on every Git push',
    ],
    milestones: [
      'Build responsive frontend layout and interactive dashboard views',
      'Wire Express + MongoDB CRUD routes with schema validation',
      'Add automated tests and Docker + GitHub Actions CI workflow',
    ],
  },
  {
    id: 'proj-fs-booking-platform',
    title: 'Multi-Tenant Event Booking & Concurrency-Safe Checkout API',
    careerIds: ['full-stack-developer', 'software-developer'],
    difficulty: 'Advanced',
    estimatedHours: 26,
    description:
      'Implement atomic seat-reservation transactions preventing double-booking under concurrent traffic, paired with a crisp TypeScript React checkout flow.',
    requiredTechnologies: ['TypeScript', 'React', 'SQL', 'Node.js & Express', 'Testing & Debugging', 'System Design'],
    targetSkills: ['TypeScript', 'SQL', 'Testing & Debugging', 'REST APIs', 'Authentication & Security', 'Docker & CI/CD'],
    learningOutcomes: [
      'Prevent race conditions using SQL row locking and idempotency keys',
      'Write automated concurrency integration tests proving zero double-bookings',
      'Containerize full stack via Docker Compose for one-command local boot',
    ],
    milestones: [
      'Implement transactional booking service with idempotent keys',
      'Build seat picker UI and real-time availability polling',
      'Verify concurrent booking edge cases via automated test suite',
    ],
  },

  // PYTHON DEVELOPER PROJECTS
  {
    id: 'proj-py-fastapi-service',
    title: 'High-Throughput Async Job Queue & Webhook Microservice (FastAPI)',
    careerIds: ['python-developer', 'software-developer'],
    difficulty: 'Intermediate',
    estimatedHours: 18,
    description:
      'Build a typed FastAPI service that dispatches background scraping/notification tasks via asyncio & Redis workers with exponential backoff and Pydantic validation.',
    requiredTechnologies: ['Python', 'FastAPI / Django', 'Async & Concurrency', 'PostgreSQL', 'Testing & Debugging', 'Docker & CI/CD'],
    targetSkills: ['Python', 'FastAPI / Django', 'Async & Concurrency', 'REST APIs', 'SQL', 'Testing & Debugging'],
    learningOutcomes: [
      'Design strict Pydantic v2 request/response contracts with OpenAPI docs',
      'Avoid blocking the asyncio event loop using `httpx` and async DB drivers',
      'Achieve 90%+ pytest coverage using fixtures and mocked external webhooks',
    ],
    milestones: [
      'Scaffold FastAPI router, Pydantic schemas, and SQLAlchemy models',
      'Add async background worker queue with retry & dead-letter handling',
      'Write parametrized Pytest suite and containerize with slim Python Docker image',
    ],
  },
  {
    id: 'proj-py-cli-auditor',
    title: 'Modular Python Log & Dependency Security CLI Package',
    careerIds: ['python-developer'],
    difficulty: 'Beginner',
    estimatedHours: 12,
    description:
      'Architect a clean, OOP-driven Python CLI tool parsing large server logs via memory-safe generators (`yield`) and exporting structured vulnerability reports.',
    requiredTechnologies: ['Python', 'OOP & Design Patterns', 'Testing & Debugging', 'Linux & Shell Scripting', 'Git & GitHub'],
    targetSkills: ['Python', 'OOP & Design Patterns', 'Testing & Debugging', 'Linux & Shell Scripting', 'Git & GitHub'],
    learningOutcomes: [
      'Process multi-gigabyte log files in O(1) memory with Python generators',
      'Apply Strategy & Repository patterns for extensible output formatters (JSON/CSV)',
      'Package with `pyproject.toml`, pre-commit linters, and Pytest unit tests',
    ],
    milestones: [
      'Implement streaming generator log parser and anomaly rules',
      'Refactor output exporters using clean OOP Strategy abstractions',
      'Add comprehensive Pytest fixtures and Linux shell wrapper examples',
    ],
  },
  {
    id: 'proj-py-dsa-rate-limiter',
    title: 'Distributed Sliding-Window Rate Limiter & Cache Library',
    careerIds: ['python-developer', 'software-developer'],
    difficulty: 'Advanced',
    estimatedHours: 20,
    description:
      'Implement token-bucket and sliding-window rate limiters plus an O(1) LRU cache from scratch in Python, exposed as reusable FastAPI middleware.',
    requiredTechnologies: ['Python', 'Data Structures & Algorithms', 'OOP & Design Patterns', 'FastAPI / Django', 'Docker & CI/CD'],
    targetSkills: ['Data Structures & Algorithms', 'OOP & Design Patterns', 'Async & Concurrency', 'FastAPI / Django', 'Docker & CI/CD'],
    learningOutcomes: [
      'Combine doubly-linked lists and hash maps for exact O(1) LRU cache eviction',
      'Expose configurable middleware policies with clean SOLID interfaces',
      'Benchmark throughput under simulated concurrent load',
    ],
    milestones: [
      'Build & unit-test custom LRU cache and sliding-window limiter classes',
      'Integrate into FastAPI dependency injection middleware',
      'Automate CI test & benchmark suite via GitHub Actions',
    ],
  },

  // AI ENGINEER PROJECTS
  {
    id: 'proj-ai-rag-copilot',
    title: 'Hybrid-Search Technical Docs RAG Copilot with Citation Eval Harness',
    careerIds: ['ai-engineer', 'python-developer'],
    difficulty: 'Intermediate',
    estimatedHours: 20,
    description:
      'Build an end-to-end Retrieval-Augmented Generation assistant combining BM25 + dense vector embeddings, SSE streaming via FastAPI, and automated faithfulness evals.',
    requiredTechnologies: ['Python', 'LLMs & Prompt Engineering', 'RAG & Vector Databases', 'MLOps & Model Evaluation', 'FastAPI / Django'],
    targetSkills: ['LLMs & Prompt Engineering', 'RAG & Vector Databases', 'MLOps & Model Evaluation', 'FastAPI / Django', 'Python'],
    learningOutcomes: [
      'Design overlapping semantic chunking and hybrid retrieval with citation grounding',
      'Enforce structured tool/JSON outputs and graceful fallback on API limits',
      'Measure retrieval recall@k and answer faithfulness on a 30-question golden dataset',
    ],
    milestones: [
      'Implement document chunker, embeddings index, and hybrid retriever',
      'Expose streaming FastAPI `/ask` endpoint returning inline citations',
      'Build automated evaluation script scoring groundedness & latency',
    ],
  },
  {
    id: 'proj-ai-finetune-classifier',
    title: 'Domain Ticket Triage Classifier (Classical ML vs Transformer Benchmark)',
    careerIds: ['ai-engineer', 'data-analyst'],
    difficulty: 'Intermediate',
    estimatedHours: 18,
    description:
      'Compare TF-IDF + Logistic Regression baselines against a fine-tuned PyTorch/HuggingFace transformer on imbalanced support tickets, tracking metrics cleanly.',
    requiredTechnologies: ['Python', 'Machine Learning', 'Deep Learning / PyTorch', 'Pandas & NumPy', 'MLOps & Model Evaluation'],
    targetSkills: ['Machine Learning', 'Deep Learning / PyTorch', 'Pandas & NumPy', 'MLOps & Model Evaluation', 'Git & GitHub'],
    learningOutcomes: [
      'Prevent train/test leakage and optimize F1/PR-AUC on imbalanced classes',
      'Write clean PyTorch validation loops using `model.eval()` and `torch.no_grad()`',
      'Compare accuracy, p95 latency, and inference cost across candidate models',
    ],
    milestones: [
      'Prepare leak-free stratified train/val/test splits in Pandas',
      'Train scikit-learn baseline and log precision-recall metrics',
      'Fine-tune compact transformer in PyTorch and benchmark latency/F1',
    ],
  },
  {
    id: 'proj-ai-agent-evaluator',
    title: 'Production Multi-Step AI Agent with Guardrails & Dockerized Inference',
    careerIds: ['ai-engineer'],
    difficulty: 'Advanced',
    estimatedHours: 24,
    description:
      'Architect an AI research/workflow agent using strict tool-calling schemas, prompt-injection safeguards, telemetry logging, and containerized FastAPI deployment.',
    requiredTechnologies: ['LLMs & Prompt Engineering', 'RAG & Vector Databases', 'MLOps & Model Evaluation', 'Docker & CI/CD', 'FastAPI / Django'],
    targetSkills: ['LLMs & Prompt Engineering', 'MLOps & Model Evaluation', 'Docker & CI/CD', 'FastAPI / Django', 'Git & GitHub'],
    learningOutcomes: [
      'Implement deterministic JSON tool-calling loops with step limits and retries',
      'Track token usage, latency, and guardrail pass rates per run',
      'Package and ship reproducible container builds with CI evaluation checks',
    ],
    milestones: [
      'Define typed tool schemas and bounded agent orchestration loop',
      'Add structured evaluation tests for tool selection accuracy',
      'Containerize service with Docker and document architecture trade-offs',
    ],
  },

  // SOFTWARE DEVELOPER PROJECTS
  {
    id: 'proj-sw-url-shortener-sd',
    title: 'Scalable URL Shortener & Analytics Engine (Clean Architecture + Caching)',
    careerIds: ['software-developer', 'full-stack-developer'],
    difficulty: 'Intermediate',
    estimatedHours: 20,
    description:
      'Build a high-speed URL shortening service applying SOLID repository patterns, Cache-Aside caching, SQL indexing, and automated unit + integration test suites.',
    requiredTechnologies: ['System Design', 'OOP & Design Patterns', 'SQL', 'REST APIs', 'Testing & Debugging', 'Docker & CI/CD'],
    targetSkills: ['System Design', 'OOP & Design Patterns', 'SQL', 'REST APIs', 'Testing & Debugging', 'Docker & CI/CD'],
    learningOutcomes: [
      'Apply Dependency Inversion to decouple domain logic from storage adapters',
      'Use B-tree indexed lookups + Cache-Aside pattern for sub-10ms redirects',
      'Document capacity estimation, hash collision strategies, and scaling bottlenecks',
    ],
    milestones: [
      'Model clean domain services and database schema with unique indexes',
      'Add Cache-Aside read layer and asynchronous click-count aggregation',
      'Write unit + integration test pyramid and Dockerize with CI workflow',
    ],
  },
  {
    id: 'proj-sw-dsa-visualizer',
    title: 'Interactive Graph Pathfinding & Task Scheduler Engine',
    careerIds: ['software-developer'],
    difficulty: 'Beginner',
    estimatedHours: 14,
    description:
      'Implement core graph algorithms (BFS, Dijkstra, Topological Sort, Cycle Detection) as a strongly tested dependency-resolution library and visual task planner.',
    requiredTechnologies: ['Data Structures & Algorithms', 'OOP & Design Patterns', 'Testing & Debugging', 'Git & GitHub'],
    targetSkills: ['Data Structures & Algorithms', 'OOP & Design Patterns', 'Testing & Debugging', 'Git & GitHub', 'Python'],
    learningOutcomes: [
      'Master BFS shortest paths, priority queues (min-heaps), and DAG cycle detection',
      'Prove correctness across edge cases (disconnected graphs, cycles, large inputs)',
      'Maintain clean Git commit history and modular documentation',
    ],
    milestones: [
      'Implement graph representations and BFS/Dijkstra/TopoSort modules',
      'Add edge-case test suite covering cycles and disconnected nodes',
      'Expose clean CLI or interactive planner showing execution steps',
    ],
  },
  {
    id: 'proj-sw-cloud-observability',
    title: 'Fault-Tolerant Order Processing Service Deployed to Cloud with CI/CD',
    careerIds: ['software-developer', 'python-developer'],
    difficulty: 'Advanced',
    estimatedHours: 25,
    description:
      'Engineer an idempotent order & inventory service featuring structured JSON logging, health probes, Linux container scripts, and least-privilege cloud deployment.',
    requiredTechnologies: ['System Design', 'Cloud Platforms (AWS/GCP)', 'Docker & CI/CD', 'Linux & Shell Scripting', 'SQL', 'REST APIs'],
    targetSkills: ['System Design', 'Cloud Platforms (AWS/GCP)', 'Docker & CI/CD', 'Linux & Shell Scripting', 'SQL', 'REST APIs'],
    learningOutcomes: [
      'Handle transient failures with idempotency keys and health readiness probes',
      'Write shell automation scripts and multi-stage Docker builds',
      'Configure IAM least-privilege credentials and automated CI/CD deploy pipelines',
    ],
    milestones: [
      'Build transactional REST API with idempotency and structured telemetry',
      'Write Linux startup scripts, Dockerfile, and GitHub Actions pipeline',
      'Deploy service to cloud container runtime and verify load/failure behavior',
    ],
  },
];
