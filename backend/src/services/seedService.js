import crypto from 'node:crypto';
import { getCollection } from '../db/database.js';
import { hashPassword } from '../middleware/auth.js';

export const DEMO_USER_EMAIL = 'aarav.sharma@skillnova.edu';
export const DEMO_USER_PASSWORD = 'Demo@2026';

export async function ensureDemoStudentSeeded({ forceReset = false } = {}) {
  const users = getCollection('users');
  const existing = await users.findOne({ email: DEMO_USER_EMAIL });
  if (existing && !forceReset) {
    return existing;
  }

  const userId = existing?._id || 'demo-student-aarav';

  if (forceReset && existing) {
    await getCollection('resumes').deleteMany({ userId });
    await getCollection('roadmaps').deleteMany({ userId });
    await getCollection('quiz_attempts').deleteMany({ userId });
    await getCollection('quiz_sessions').deleteMany({ userId });
    await getCollection('project_progress').deleteMany({ userId });
    await getCollection('learning_progress').deleteMany({ userId });
    await getCollection('practice_progress').deleteMany({ userId });
    await users.deleteMany({ _id: userId });
  }

  const now = new Date().toISOString();
  const userDoc = {
    _id: userId,
    name: 'Aarav Sharma',
    email: DEMO_USER_EMAIL,
    passwordHash: hashPassword(DEMO_USER_PASSWORD),
    headline: 'Final-Year B.Tech Student | Aspiring Data Analyst',
    university: 'National Institute of Technology',
    graduationYear: '2027',
    location: 'Bengaluru, India',
    bio: 'Passionate about uncovering product & customer insights using Python, SQL, and dashboards. Currently bridging statistical A/B testing and Power BI gaps.',
    targetCareerId: 'data-analyst',
    experienceLevel: 'intermediate',
    weeklyStudyHours: 10,
    isDemo: true,
    createdAt: now,
    updatedAt: now,
  };

  await users.insertOne(userDoc);

  const baselineSkills = [
    { name: 'Python', category: 'Core Languages', proficiencyScore: 66, level: 'intermediate', source: 'resume', verified: false },
    { name: 'SQL', category: 'Databases & Data', proficiencyScore: 54, level: 'beginner', source: 'resume', verified: false },
    { name: 'Excel & Spreadsheets', category: 'Data Analytics & BI', proficiencyScore: 76, level: 'intermediate', source: 'resume', verified: false },
    { name: 'Pandas & NumPy', category: 'Data Analytics & BI', proficiencyScore: 50, level: 'beginner', source: 'resume', verified: false },
    { name: 'Git & GitHub', category: 'CS & Engineering', proficiencyScore: 65, level: 'intermediate', source: 'resume', verified: false },
  ];

  const currentSkills = [
    { name: 'Python', category: 'Core Languages', proficiencyScore: 74, level: 'intermediate', source: 'resume', verified: true, lastAssessedAt: now },
    { name: 'SQL', category: 'Databases & Data', proficiencyScore: 62, level: 'intermediate', source: 'quiz', verified: false, lastAssessedAt: now },
    { name: 'Excel & Spreadsheets', category: 'Data Analytics & BI', proficiencyScore: 84, level: 'advanced', source: 'quiz', verified: true, lastAssessedAt: now },
    { name: 'Pandas & NumPy', category: 'Data Analytics & BI', proficiencyScore: 64, level: 'intermediate', source: 'roadmap', verified: false, lastAssessedAt: now },
    { name: 'Data Visualization', category: 'Data Analytics & BI', proficiencyScore: 42, level: 'beginner', source: 'resume', verified: false },
    { name: 'Git & GitHub', category: 'CS & Engineering', proficiencyScore: 68, level: 'intermediate', source: 'resume', verified: false },
  ];

  await getCollection('resumes').updateOne(
    { userId },
    {
      $set: {
        userId,
        fileName: 'Aarav_Sharma_Data_Resume.pdf',
        uploadedAt: now,
        candidateName: 'Aarav Sharma',
        email: DEMO_USER_EMAIL,
        phone: '+91 98765 43210',
        headline: 'Data Science & Analytics Undergraduate',
        summary:
          'Analytical B.Tech student experienced with Python scripting, Excel pivot modeling, and introductory SQL analytics. Looking to master advanced SQL window functions, Power BI, and statistical A/B testing.',
        skills: currentSkills,
        baselineSkills,
        education: [
          {
            id: 'edu-1',
            degree: 'B.Tech in Computer Science & Engineering',
            institution: 'National Institute of Technology',
            period: '2023 – 2027',
            gpa: '8.7 / 10.0',
          },
        ],
        certifications: [
          { id: 'cert-1', name: 'Google Data Analytics Foundations', issuer: 'Coursera', year: '2025' },
          { id: 'cert-2', name: 'Python for Everybody Specialization', issuer: 'University of Michigan', year: '2024' },
        ],
        experience: [
          {
            id: 'exp-1',
            role: 'Business Operations Intern',
            company: 'CartPulse Retail',
            duration: 'May 2025 – Jul 2025',
            highlights:
              'Automated weekly SKU stockout spreadsheets using Excel XLOOKUP & pivot tables; wrote exploratory SQL queries to track regional fulfillment delays.',
            technologies: ['Excel & Spreadsheets', 'SQL'],
          },
        ],
        projects: [
          {
            id: 'rproj-1',
            title: 'Campus Dining Waste & Demand Tracker',
            description: 'Cleaned 3 months of dining swipe logs in Python and Pandas to identify peak food surplus hours, cutting waste estimates by 18%.',
            technologies: ['Python', 'Pandas & NumPy', 'Data Visualization'],
          },
          {
            id: 'rproj-2',
            title: 'Monthly Sales KPI Workbook',
            description: 'Built dynamic Excel cohort revenue tables with automated variance alerts for student club merchandising.',
            technologies: ['Excel & Spreadsheets'],
          },
        ],
        aiInsights:
          'Strong foundational Excel and Python profile for Data Analyst roles. Prioritizing Power BI / Tableau, Statistics & A/B Testing, Data Cleaning & ETL, and raising SQL above 85% will rapidly unlock interview readiness.',
        aiProvider: 'Skill Nova Built-in AI Engine',
        rawResumeText: 'Aarav Sharma | Data Science & Analytics Undergraduate | Skills: Python, SQL, Excel, Pandas, NumPy, Matplotlib, Git',
        updatedAt: now,
      },
    },
    { upsert: true }
  );

  await getCollection('roadmaps').updateOne(
    { userId, careerId: 'data-analyst' },
    {
      $set: {
        userId,
        careerId: 'data-analyst',
        careerTitle: 'Data Analyst',
        weeklyHours: 10,
        totalWeeks: 5,
        summary: '5-week personalized roadmap for Data Analyst prioritizing Power BI / Tableau, Statistics & A/B Testing, Data Cleaning & ETL, and advanced SQL.',
        aiProvider: 'Skill Nova Built-in AI Engine',
        generatedAt: now,
        weeks: [
          {
            weekNumber: 1,
            title: 'Week 1: SQL & Pandas & NumPy (Strengthen Core Foundations)',
            focusSkills: ['SQL', 'Pandas & NumPy'],
            estimatedHours: 10,
            objective: 'Master multi-table SQL joins, CTEs, window functions, and vectorized Pandas aggregations.',
            resources: [
              { title: 'Mode SQL Tutorial (Basic to Window Functions)', provider: 'Mode Analytics', url: 'https://mode.com/sql-tutorial/', type: 'Interactive Guide', hours: 8 },
              { title: 'Kaggle Pandas Micro-Course', provider: 'Kaggle Learn', url: 'https://www.kaggle.com/learn/pandas', type: 'Hands-on Lab', hours: 6 },
            ],
            tasks: [
              {
                id: 'demo-t1',
                title: 'Complete CTE & Window Functions SQL Drills',
                type: 'Learning',
                estimatedHours: 4,
                objective: 'Write RANK(), DENSE_RANK(), and rolling 7-day SUM() OVER queries.',
                practicalActivity: 'Solve 8 retention and ranking SQL queries on an orders dataset.',
                targetSkills: ['SQL'],
                completed: true,
              },
              {
                id: 'demo-t2',
                title: 'Refactor Loops to Vectorized Pandas Transform',
                type: 'Practice',
                estimatedHours: 3,
                objective: 'Replace iterative dataframe loops with groupby().transform() and merge().',
                practicalActivity: 'Compute per-customer lifetime spend and cohort month in a Jupyter notebook.',
                targetSkills: ['Pandas & NumPy'],
                completed: true,
              },
              {
                id: 'demo-t3',
                title: 'Publish SQL + Pandas Funnel Audit Script',
                type: 'Project Activity',
                estimatedHours: 3,
                objective: 'Connect SQL query outputs cleanly into Pandas summary tables.',
                practicalActivity: 'Export conversion funnel drop-off percentages by traffic channel.',
                targetSkills: ['SQL', 'Pandas & NumPy'],
                completed: false,
              },
            ],
          },
          {
            weekNumber: 2,
            title: 'Week 2: Power BI / Tableau (Close Critical Gap)',
            focusSkills: ['Power BI / Tableau', 'Data Visualization'],
            estimatedHours: 10,
            objective: 'Bridge your missing Power BI / Tableau skill from 0% toward the 75% benchmark.',
            resources: [
              { title: 'Microsoft Learn: Get Started with Power BI', provider: 'Microsoft Learn', url: 'https://learn.microsoft.com/en-us/training/powerplatform/power-bi', type: 'Guided Path', hours: 8 },
            ],
            tasks: [
              {
                id: 'demo-t4',
                title: 'Learn Star Schema Modeling & DAX Measures',
                type: 'Learning',
                estimatedHours: 4,
                objective: 'Understand fact vs dimension tables and dynamic filter-context DAX measures.',
                practicalActivity: 'Model an e-commerce fact_orders table joined to dim_customers and dim_calendar.',
                targetSkills: ['Power BI / Tableau'],
                completed: false,
              },
              {
                id: 'demo-t5',
                title: 'Build Interactive Executive Revenue Dashboard',
                type: 'Practice',
                estimatedHours: 4,
                objective: 'Combine KPI cards, YoY trend lines, and regional slicers with clean zero-baseline bar charts.',
                practicalActivity: 'Add drill-through tooltips highlighting top churned customer segments.',
                targetSkills: ['Power BI / Tableau', 'Data Visualization'],
                completed: false,
              },
              {
                id: 'demo-t6',
                title: 'Write Stakeholder Insight Brief',
                type: 'Project Activity',
                estimatedHours: 2,
                objective: 'Translate visual findings into 3 measurable business actions.',
                practicalActivity: 'Annotate dashboard screenshots with clear executive takeaway callouts.',
                targetSkills: ['Data Visualization'],
                completed: false,
              },
            ],
          },
          {
            weekNumber: 3,
            title: 'Week 3: Statistics & A/B Testing (Close Critical Gap)',
            focusSkills: ['Statistics & A/B Testing'],
            estimatedHours: 10,
            objective: 'Master hypothesis testing, confidence intervals, statistical power, and experiment design.',
            resources: [
              { title: 'StatQuest: Statistics Fundamentals', provider: 'StatQuest', url: 'https://statquest.org/', type: 'Video Series', hours: 7 },
            ],
            tasks: [
              {
                id: 'demo-t7',
                title: 'Study Hypothesis Testing, p-values & Peeking Bias',
                type: 'Learning',
                estimatedHours: 4,
                objective: 'Calculate minimum detectable effect, sample size, and two-sample test significance.',
                practicalActivity: 'Compute power and Type I/II error trade-offs for a pricing experiment.',
                targetSkills: ['Statistics & A/B Testing'],
                completed: false,
              },
              {
                id: 'demo-t8',
                title: 'Run Python A/B Experiment Evaluation Notebook',
                type: 'Practice',
                estimatedHours: 4,
                objective: 'Execute chi-square and Welch t-tests on conversion and revenue-per-user data.',
                practicalActivity: 'Visualize 95% confidence intervals across mobile vs desktop user cohorts.',
                targetSkills: ['Statistics & A/B Testing', 'Python'],
                completed: false,
              },
              {
                id: 'demo-t9',
                title: 'Pass Statistics & A/B Testing Verification Quiz',
                type: 'Project Activity',
                estimatedHours: 2,
                objective: 'Validate practical experiment-design intuition under timed assessment.',
                practicalActivity: 'Complete the targeted Statistics & A/B Testing quiz in Skill Nova.',
                targetSkills: ['Statistics & A/B Testing'],
                completed: false,
              },
            ],
          },
          {
            weekNumber: 4,
            title: 'Week 4: Data Cleaning & ETL (Close High-Priority Gap)',
            focusSkills: ['Data Cleaning & ETL', 'SQL'],
            estimatedHours: 10,
            objective: 'Build idempotent cleaning workflows handling missingness bias, outliers, and schema checks.',
            resources: [
              { title: 'Kaggle Data Cleaning Course', provider: 'Kaggle Learn', url: 'https://www.kaggle.com/learn/data-cleaning', type: 'Interactive Lab', hours: 4 },
            ],
            tasks: [
              {
                id: 'demo-t10',
                title: 'Master Missingness Diagnostics & Deduplication',
                type: 'Learning',
                estimatedHours: 4,
                objective: 'Distinguish MCAR/MAR/MNAR missing patterns and enforce idempotent MERGE pipelines.',
                practicalActivity: 'Audit a dirty SaaS billing CSV for duplicate invoices and timezone drift.',
                targetSkills: ['Data Cleaning & ETL'],
                completed: false,
              },
              {
                id: 'demo-t11',
                title: 'Build Reusable Automated Data Quality Validator',
                type: 'Practice',
                estimatedHours: 4,
                objective: 'Assert null thresholds, primary key uniqueness, and valid date ranges before loading.',
                practicalActivity: 'Write a clean Python + SQL ingestion script producing a data quality report.',
                targetSkills: ['Data Cleaning & ETL', 'SQL'],
                completed: false,
              },
              {
                id: 'demo-t12',
                title: 'Document ETL Pipeline Lineage & Failure Recovery',
                type: 'Project Activity',
                estimatedHours: 2,
                objective: 'Ensure rerunning failed jobs never duplicates analytical metrics.',
                practicalActivity: 'Add unit checks verifying idempotent re-runs produce identical row counts.',
                targetSkills: ['Data Cleaning & ETL'],
                completed: false,
              },
            ],
          },
          {
            weekNumber: 5,
            title: 'Week 5: Applied ML Churn & Job-Readiness Capstone',
            focusSkills: ['Machine Learning', 'SQL', 'Power BI / Tableau'],
            estimatedHours: 10,
            objective: 'Synthesize SQL, BI, statistics, and baseline churn modeling into interview-ready portfolio proof.',
            resources: [
              { title: 'Intro to Machine Learning', provider: 'Kaggle Learn', url: 'https://www.kaggle.com/learn/intro-to-machine-learning', type: 'Interactive Course', hours: 5 },
            ],
            tasks: [
              {
                id: 'demo-t13',
                title: 'Train Interpretable Churn Segmentation Model',
                type: 'Learning',
                estimatedHours: 4,
                objective: 'Prevent data leakage and interpret logistic regression / tree feature importances.',
                practicalActivity: 'Segment customers into Low / Medium / High churn risk cohorts.',
                targetSkills: ['Machine Learning'],
                completed: false,
              },
              {
                id: 'demo-t14',
                title: 'Complete E-Commerce SQL + BI Portfolio Project',
                type: 'Project Activity',
                estimatedHours: 4,
                objective: 'Ship end-to-end case study with SQL queries, visual dashboard, and business memo.',
                practicalActivity: 'Mark your E-Commerce Funnel SQL project completed with GitHub link.',
                targetSkills: ['SQL', 'Power BI / Tableau'],
                completed: false,
              },
              {
                id: 'demo-t15',
                title: 'Final Adaptive Career Verification Quiz',
                type: 'Practice',
                estimatedHours: 2,
                objective: 'Score 80%+ across Data Analyst verification topics.',
                practicalActivity: 'Run Career Readiness Simulator to confirm 80+ Job-Ready status.',
                targetSkills: ['SQL', 'Statistics & A/B Testing'],
                completed: false,
              },
            ],
          },
        ],
      },
    },
    { upsert: true }
  );

  const earlier1 = new Date(Date.now() - 4 * 86400 * 1000).toISOString();
  const earlier2 = new Date(Date.now() - 2 * 86400 * 1000).toISOString();

  await getCollection('quiz_attempts').insertOne({
    _id: `demo-qa-${crypto.randomUUID().slice(0, 6)}`,
    userId,
    careerId: 'data-analyst',
    careerTitle: 'Data Analyst',
    focusSkill: 'Excel & Spreadsheets',
    difficulty: 'intermediate',
    totalQuestions: 4,
    correctCount: 4,
    scorePercent: 100,
    weakAreas: [],
    verifiedSkills: ['Excel & Spreadsheets', 'Python'],
    createdAt: earlier1,
  });

  await getCollection('quiz_attempts').insertOne({
    _id: `demo-qa-${crypto.randomUUID().slice(0, 6)}`,
    userId,
    careerId: 'data-analyst',
    careerTitle: 'Data Analyst',
    focusSkill: 'SQL',
    difficulty: 'intermediate',
    totalQuestions: 4,
    correctCount: 2,
    scorePercent: 50,
    weakAreas: ['SQL'],
    verifiedSkills: [],
    createdAt: earlier2,
  });

  await getCollection('project_progress').updateOne(
    { userId, projectId: 'proj-da-ecommerce-sql' },
    {
      $set: {
        userId,
        projectId: 'proj-da-ecommerce-sql',
        status: 'in_progress',
        repoUrl: 'https://github.com/aarav-sharma/ecommerce-cohort-sql',
        notes: 'Completed funnel CTE queries; building cohort retention visuals next.',
        updatedAt: earlier2,
      },
    },
    { upsert: true }
  );

  await getCollection('learning_progress').updateOne(
    { userId, courseId: 'course-sql' },
    {
      $set: {
        userId,
        courseId: 'course-sql',
        skill: 'SQL',
        completedModuleIds: ['sql-m1'],
        labNotesByModule: {
          'sql-m1': "SELECT category, COUNT(*) AS orders, SUM(amount) AS revenue FROM orders WHERE status = 'completed' GROUP BY category HAVING COUNT(*) > 10;",
        },
        updatedAt: earlier1,
      },
    },
    { upsert: true }
  );

  return userDoc;
}
