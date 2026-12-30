# Skill Nova — Personalised Learning Gap Identifier

> **"Don't Just Learn More. Learn What You're Missing."**

Skill Nova is a full-stack, AI-powered career readiness and learning gap platform built with **React**, **Tailwind CSS**, **Recharts**, **Node.js / Express**, and a **MongoDB-compatible persistent document store** (supporting both zero-config local persistence and live MongoDB Atlas via `MONGODB_URI`, plus optional Google Gemini or OpenAI API keys).

---

## Key Modules & Features

1. **User Authentication & Student Profiles**
   - Secure registration, login, logout (with server-side JWT revocation), and profile editing (`name`, `headline`, `university`, `graduationYear`, `experienceLevel`, `weeklyStudyHours`, `targetCareerId`).
   - 1-click **Demo Student Login** (`aarav.sharma@skillnova.edu` / `Demo@2026`) pre-loaded with realistic synchronized student progress.

2. **AI Resume Analyzer (Real PDF Parsing + Full Editing)**
   - Drag-and-drop PDF upload validated via file type, size limits (10 MB), `%PDF-` magic header, and selectable-text verification.
   - Extracts **skills** (normalized across 40+ canonical skill categories & aliases), **education**, **certifications**, **experience**, and **projects** using `pdfjs-dist` + AI analysis.
   - Includes **Edit Extracted Info** mode to modify, add, or remove any skill, proficiency score, education, certification, experience, or project and sync across the platform.
   - Includes 3 downloadable sample PDF resumes (`Data Analyst`, `Full Stack Developer`, `AI Engineer`) for immediate testing.

3. **Career Selection (5 Core Tracks)**
   - **Data Analyst**, **Full Stack Developer**, **Python Developer**, **AI Engineer**, and **Software Developer**.
   - Displays essential skills, priority weights (`Critical`, `High`, `Important`), target proficiency benchmarks, core tools, and market context.

4. **AI Skill Gap Detector**
   - Compares synchronized student skills against target career requirements to classify **Matched**, **Weak**, and **Missing** skills.
   - Ranks gaps by `importanceWeight × gapMagnitude` and visualizes them via Radar Charts, Category Proficiency Bars, and benchmark progress bars.

5. **AI Personalised Career Roadmap**
   - Generates a customized 4–6 week learning schedule calibrated to your weekly study hours and prioritized skill gaps.
   - Includes learning topics, objectives, estimated hours, practical hands-on activities, curated external resources, and interactive completion checkboxes that synchronize skill proficiency.

6. **Skill Verification Quiz**
   - Generates adaptive or skill-targeted multiple-choice quizzes tailored to your career and proficiency level.
   - Grades answers server-side, displays detailed explanations, identifies weak areas, awards **Verified** skill badges, and stores full quiz attempt history.

7. **AI Project Recommendations**
   - Recommends and ranks practical portfolio projects based on how many missing/weak skills they close for your selected career.
   - Tracks project status (`Not Started`, `In Progress`, `Completed`), repository URLs, and notes while awarding practical skill upgrades upon completion.

8. **Career Readiness Dashboard & Career Readiness Simulator**
   - Transparent scoring formula:
     - **50%** Weighted Skill Coverage & Proficiency
     - **20%** Skill Verification Quiz Accuracy & Breadth
     - **15%** Personalized Roadmap Task Completion
     - **15%** Applied Gap-Bridging Projects (3 core projects = 100%)
   - Interactive Simulator lets you compare **Initial Resume Baseline (Before)** vs. **Live Progress (Current)** vs. **What-If Simulated Actions** (toggling upcoming roadmap tasks, quiz passes, and projects) and inspect remaining skill gaps.

---

## Running Locally

### 1. Backend
```powershell
cd SkillNova/backend
npm.cmd install
npm.cmd start
# Runs on http://localhost:5050
```

Optional `.env` configuration (copy `.env.example` to `.env`):
- `MONGODB_URI`: Connect to MongoDB Atlas / local `mongod` (defaults to zero-config persistent document store at `backend/data/skillnova-db.json`).
- `GEMINI_API_KEY` or `OPENAI_API_KEY`: Enable live external LLM resume extraction & roadmap/quiz enrichment (defaults to Skill Nova's built-in Career Intelligence Engine).

### 2. Frontend
```powershell
cd SkillNova/frontend
npm.cmd install
npm.cmd run dev
# Runs on http://localhost:5173 (proxying /api to http://localhost:5050)
```

### 3. Automated Backend Integration Tests
```powershell
cd SkillNova/backend
node --test tests/api.test.js
```
