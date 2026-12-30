import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import http from 'node:http';
import PDFDocument from 'pdfkit';

import { connectDatabase, closeDatabase } from '../src/db/database.js';
import { ensureDemoStudentSeeded } from '../src/services/seedService.js';
import { generateSampleResumePdf } from '../src/services/pdfService.js';
import { createApp } from '../src/app.js';

let server;
let baseUrl;
let tempDbPath;

async function apiFetch(route, options = {}) {
  const res = await fetch(`${baseUrl}${route}`, options);
  const contentType = res.headers.get('content-type') || '';
  const body = contentType.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, body };
}

async function createBlankPdfBuffer() {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.text('   ');
    doc.end();
  });
}

before(async () => {
  tempDbPath = path.join(os.tmpdir(), `skillnova-test-${Date.now()}.json`);
  await connectDatabase(tempDbPath);
  await ensureDemoStudentSeeded({ forceReset: true });
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await closeDatabase();
  await fs.rm(tempDbPath, { force: true }).catch(() => {});
});

test('Health and 5 Career Tracks endpoint work properly', async () => {
  const health = await apiFetch('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.status, 'ok');

  const careers = await apiFetch('/api/careers');
  assert.equal(careers.status, 200);
  assert.equal(careers.body.careers.length, 5);
  const titles = careers.body.careers.map((c) => c.title);
  assert.ok(titles.includes('Data Analyst'));
  assert.ok(titles.includes('Full Stack Developer'));
  assert.ok(titles.includes('Python Developer'));
  assert.ok(titles.includes('AI Engineer'));
  assert.ok(titles.includes('Software Developer'));
});

test('Demo login returns pre-seeded synchronized student state', async () => {
  const login = await apiFetch('/api/auth/demo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(login.status, 200);
  assert.ok(login.body.token);
  assert.equal(login.body.user.email, 'aarav.sharma@skillnova.edu');

  const dash = await apiFetch('/api/dashboard', {
    headers: { Authorization: `Bearer ${login.body.token}` },
  });
  assert.equal(dash.status, 200);
  assert.ok(dash.body.readiness.overallScore > 20);
  assert.ok(dash.body.readiness.gapAnalysis.missingCount >= 3);
  assert.ok(dash.body.roadmap.weeks.length >= 4);
  assert.ok(dash.body.quizAttempts.length >= 2);
  assert.ok(dash.body.projects.length >= 5);
});

test('Registration, duplicate guard, login, profile update, and logout revocation', async () => {
  const email = `student.${Date.now()}@test.edu`;
  const reg = await apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Elena Rostova',
      email,
      password: 'Password123!',
      targetCareerId: 'full-stack-developer',
      experienceLevel: 'beginner',
    }),
  });
  assert.equal(reg.status, 201);
  assert.ok(reg.body.token);

  const dup = await apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Dup', email, password: 'Password123!' }),
  });
  assert.equal(dup.status, 409);

  const badLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'wrong' }),
  });
  assert.equal(badLogin.status, 401);

  const update = await apiFetch('/api/auth/profile', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${reg.body.token}`,
    },
    body: JSON.stringify({ university: 'MIT', weeklyStudyHours: 14 }),
  });
  assert.equal(update.status, 200);
  assert.equal(update.body.user.university, 'MIT');
  assert.equal(update.body.user.weeklyStudyHours, 14);

  const logout = await apiFetch('/api/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${reg.body.token}` },
  });
  assert.equal(logout.status, 200);

  const afterLogout = await apiFetch('/api/auth/me', {
    headers: { Authorization: `Bearer ${reg.body.token}` },
  });
  assert.equal(afterLogout.status, 401);
});

test('PDF resume upload validates bad files and parses valid PDFs + edits sync cleanly', async () => {
  const reg = await apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Liam Tester',
      email: `liam.${Date.now()}@test.edu`,
      password: 'Password123!',
      targetCareerId: 'full-stack-developer',
    }),
  });
  const token = reg.body.token;

  const badForm = new FormData();
  badForm.append('file', new Blob(['not actually a pdf'], { type: 'application/pdf' }), 'fake.pdf');
  const badRes = await apiFetch('/api/resume/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: badForm,
  });
  assert.equal(badRes.status, 400);

  const blankBuf = await createBlankPdfBuffer();
  const blankForm = new FormData();
  blankForm.append('file', new Blob([blankBuf], { type: 'application/pdf' }), 'blank.pdf');
  const blankRes = await apiFetch('/api/resume/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: blankForm,
  });
  assert.equal(blankRes.status, 400);

  const { buffer, fileName } = await generateSampleResumePdf('full-stack');
  const goodForm = new FormData();
  goodForm.append('file', new Blob([buffer], { type: 'application/pdf' }), fileName);
  const uploadRes = await apiFetch('/api/resume/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: goodForm,
  });
  assert.equal(uploadRes.status, 200);
  assert.ok(uploadRes.body.resume.skills.length >= 5);
  assert.ok(uploadRes.body.resume.education.length >= 1);
  assert.ok(uploadRes.body.resume.experience.length >= 1);
  assert.ok(uploadRes.body.resume.projects.length >= 1);

  const initialScore = uploadRes.body.readiness.overallScore;

  const editedSkills = [
    ...uploadRes.body.resume.skills,
    { name: 'TypeScript', proficiencyScore: 80, level: 'advanced' },
    { name: 'Docker & CI/CD', proficiencyScore: 75, level: 'intermediate' },
  ];
  const editRes = await apiFetch('/api/resume', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ ...uploadRes.body.resume, skills: editedSkills }),
  });
  assert.equal(editRes.status, 200);
  assert.ok(editRes.body.readiness.overallScore > initialScore);

  const switchRes = await apiFetch('/api/careers/select', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ careerId: 'ai-engineer', regenerateRoadmap: true }),
  });
  assert.equal(switchRes.status, 200);
  assert.equal(switchRes.body.career.id, 'ai-engineer');
  assert.ok(switchRes.body.roadmap.weeks.length >= 4);

  const firstTask = switchRes.body.roadmap.weeks[0].tasks[0];
  const scoreBeforeTask = switchRes.body.readiness.overallScore;
  const taskToggle = await apiFetch(`/api/roadmap/tasks/${firstTask.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ completed: true }),
  });
  assert.equal(taskToggle.status, 200);
  assert.ok(taskToggle.body.readiness.overallScore >= scoreBeforeTask);

  const quizGen = await apiFetch('/api/quizzes/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ focusSkill: 'Python', difficulty: 'beginner', count: 4 }),
  });
  assert.equal(quizGen.status, 200);
  assert.equal(quizGen.body.questions.length, 4);
  assert.equal(quizGen.body.questions[0].correctIndex, undefined);

  const answers = {};
  for (const q of quizGen.body.questions) answers[q.id] = 1;
  const quizSub = await apiFetch('/api/quizzes/submit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ quizId: quizGen.body.quizId, answers }),
  });
  assert.equal(quizSub.status, 200);
  assert.equal(quizSub.body.result.attempt.totalQuestions, 4);

  const firstProj = quizSub.body.projects[0];
  const projRes = await apiFetch(`/api/projects/${firstProj.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status: 'completed', repoUrl: 'https://github.com/test/ai-proj' }),
  });
  assert.equal(projRes.status, 200);
  assert.ok(projRes.body.readiness.components.projects.completedProjects >= 1);

  const pendingTask = projRes.body.roadmap.weeks[1].tasks[0];
  const nextProj = projRes.body.projects.find((p) => p.status !== 'completed');
  const simRes = await apiFetch('/api/simulator', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      taskIds: [pendingTask.id],
      projectIds: nextProj ? [nextProj.id] : [],
      simulatedQuizTargets: [{ skill: 'RAG & Vector Databases', score: 90 }],
    }),
  });
  assert.equal(simRes.status, 200);
  assert.ok(simRes.body.simulation.simulated.overallScore > simRes.body.simulation.current.overallScore);
});

test('Pasted resume text analysis and password update endpoints work cleanly', async () => {
  const email = `paste.${Date.now()}@test.edu`;
  const reg = await apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Sam Patel',
      email,
      password: 'OldPassword1!',
      targetCareerId: 'python-developer',
    }),
  });
  assert.equal(reg.status, 201);
  const token = reg.body.token;

  const shortTextRes = await apiFetch('/api/resume/analyze-text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ text: 'too short' }),
  });
  assert.equal(shortTextRes.status, 400);

  const pasteRes = await apiFetch('/api/resume/analyze-text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      fileName: 'LinkedIn_Import.txt',
      text: `Sam Patel\nSummary: Python developer building FastAPI services and SQL databases.\nSkills: Python, FastAPI, PostgreSQL, Pytest, Git, Docker\nEducation: B.S. Computer Science - State University (2022 - 2026)`,
    }),
  });
  assert.equal(pasteRes.status, 200);
  assert.ok(pasteRes.body.resume.skills.length >= 4);

  const badPwd = await apiFetch('/api/auth/password', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ currentPassword: 'WrongPassword', newPassword: 'NewPassword2!' }),
  });
  assert.equal(badPwd.status, 401);

  const okPwd = await apiFetch('/api/auth/password', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ currentPassword: 'OldPassword1!', newPassword: 'NewPassword2!' }),
  });
  assert.equal(okPwd.status, 200);

  const newLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'NewPassword2!' }),
  });
  assert.equal(newLogin.status, 200);

  // Test AI Resume Improve + Export PDF on thin resume
  const impRes = await apiFetch('/api/resume/improve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({}),
  });
  assert.equal(impRes.status, 200);
  assert.ok(impRes.body.improvedResume.summary.length > 40);
  assert.ok(impRes.body.qualityAfter.score >= impRes.body.qualityBefore.score);

  const pdfExportRes = await fetch(`${baseUrl}/api/resume/export-pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ resume: impRes.body.improvedResume }),
  });
  assert.equal(pdfExportRes.status, 200);
  assert.ok((pdfExportRes.headers.get('content-type') || '').includes('application/pdf'));

  // Test Built-in Learn Skills Hub endpoints (catalog + module completion + lab notes)
  const learnRes = await apiFetch('/api/learn', {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(learnRes.status, 200);
  assert.ok(Array.isArray(learnRes.body.courses) && learnRes.body.courses.length >= 25);

  const notesRes = await apiFetch('/api/learn/modules/sql-m1/notes', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ labNotes: 'SELECT * FROM orders HAVING COUNT(*) > 5;' }),
  });
  assert.equal(notesRes.status, 200);

  const scoreBeforeLearn = notesRes.body.readiness.overallScore;
  const completeModRes = await apiFetch('/api/learn/modules/sql-m1/complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ completed: true }),
  });
  assert.equal(completeModRes.status, 200);
  const sqlCourseAfter = completeModRes.body.courses.find((c) => c.id === 'course-sql');
  assert.equal(sqlCourseAfter.completedCount, 1);
  assert.equal(sqlCourseAfter.modules[0].labNotes, 'SELECT * FROM orders HAVING COUNT(*) > 5;');
  assert.ok(completeModRes.body.readiness.overallScore >= scoreBeforeLearn);

  // Test Non-Repeatable Quiz Generation across consecutive quizzes for same skill
  const quizRun1 = await apiFetch('/api/quizzes/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ focusSkill: 'Python', difficulty: 'beginner', count: 4 }),
  });
  assert.equal(quizRun1.status, 200);
  const run1Ids = new Set(quizRun1.body.questions.map((q) => q.id));
  const run1Prompts = new Set(quizRun1.body.questions.map((q) => q.question.trim().toLowerCase()));

  const quizRun2 = await apiFetch('/api/quizzes/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ focusSkill: 'Python', difficulty: 'beginner', count: 4 }),
  });
  assert.equal(quizRun2.status, 200);
  assert.equal(quizRun2.body.questions.length, 4);
  for (const q of quizRun2.body.questions) {
    assert.equal(run1Ids.has(q.id), false, `Repeated question id detected: ${q.id}`);
    assert.equal(run1Prompts.has(q.question.trim().toLowerCase()), false, `Repeated prompt detected`);
  }

  // Test Practice Lab Compilers (JS, TypeScript, SQL) + Non-Repeatable Challenges
  const jsRun = await apiFetch('/api/practice/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ language: 'javascript', code: 'console.log(6 * 7);' }),
  });
  assert.equal(jsRun.status, 200);
  assert.equal(jsRun.body.ok, true);
  assert.equal(jsRun.body.stdout.trim(), '42');

  const tsRun = await apiFetch('/api/practice/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ language: 'typescript', code: 'const score: number = 99; console.log(score);' }),
  });
  assert.equal(tsRun.status, 200);
  assert.equal(tsRun.body.ok, true);
  assert.equal(tsRun.body.stdout.trim(), '99');

  const sqlRun = await apiFetch('/api/practice/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      language: 'sql',
      code: "SELECT u.name, SUM(o.amount) AS spend FROM users u INNER JOIN orders o ON u.id = o.user_id WHERE o.status = 'completed' GROUP BY u.name ORDER BY spend DESC;",
    }),
  });
  assert.equal(sqlRun.status, 200);
  assert.equal(sqlRun.body.ok, true, sqlRun.body.stderr || 'SQL failed');
  assert.ok(sqlRun.body.rows.length >= 2);

  const cRun = await apiFetch('/api/practice/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      language: 'c',
      code: '#include <stdio.h>\nint fact(int n){ return n<=1 ? 1 : n*fact(n-1); }\nint main(void){ printf("fact=%d\\n", fact(5)); return 0; }',
    }),
  });
  assert.equal(cRun.status, 200);
  assert.equal(cRun.body.ok, true, cRun.body.stderr || 'C failed');
  assert.equal(cRun.body.stdout.trim(), 'fact=120');

  const ch1 = await apiFetch('/api/practice/challenges/next-unseen', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ language: 'all' }),
  });
  assert.equal(ch1.status, 200);
  const ch2 = await apiFetch('/api/practice/challenges/next-unseen', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ language: 'all', currentChallengeId: ch1.body.challenge.id }),
  });
  assert.equal(ch2.status, 200);
  assert.notEqual(ch2.body.challenge.id, ch1.body.challenge.id);
});
