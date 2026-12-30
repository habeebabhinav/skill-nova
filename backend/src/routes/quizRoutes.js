import { Router } from 'express';
import crypto from 'node:crypto';
import { getCollection } from '../db/database.js';
import { getCareerById } from '../data/careersCatalog.js';
import { normalizeSkillEntry, skillsMatch } from '../data/skillTaxonomy.js';
import { requireAuth } from '../middleware/auth.js';
import { generateAdaptiveQuiz } from '../services/aiService.js';
import { normalizePrompt } from '../services/dynamicQuestionService.js';
import { clampScore, scoreToLevel } from '../services/readinessEngine.js';
import { extractAiOverride, getSynchronizedStudentState } from '../services/studentStateService.js';

const router = Router();

router.get('/history', requireAuth, async (req, res, next) => {
  try {
    const [career, history, sessions] = [
      getCareerById(req.user.targetCareerId),
      await getCollection('quiz_attempts').find({ userId: req.user._id }, { sort: { createdAt: -1 } }),
      await getCollection('quiz_sessions').find({ userId: req.user._id }),
    ];
    const seenIds = new Set();
    for (const sess of sessions) {
      for (const q of sess.questions || []) {
        if (q?.id) seenIds.add(q.id);
      }
    }
    return res.json({
      history,
      availableSkills: career.requiredSkills.map((s) => s.name),
      uniqueQuestionsSeenCount: seenIds.size,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/generate', requireAuth, async (req, res, next) => {
  try {
    const { focusSkill = 'auto', difficulty = 'adaptive', count = 6 } = req.body || {};
    const [resume, priorSessions] = await Promise.all([
      getCollection('resumes').findOne({ userId: req.user._id }),
      getCollection('quiz_sessions').find({ userId: req.user._id }),
    ]);
    const aiOverride = extractAiOverride(req);

    const excludeQuestionIds = new Set();
    const excludePrompts = new Set();
    for (const sess of priorSessions) {
      for (const q of sess.questions || []) {
        if (q?.id) excludeQuestionIds.add(q.id);
        if (q?.question) excludePrompts.add(normalizePrompt(q.question));
      }
    }

    const quiz = await generateAdaptiveQuiz({
      student: req.user,
      studentSkills: resume?.skills || [],
      careerId: req.user.targetCareerId,
      focusSkill,
      difficulty,
      count,
      aiOverride,
      excludeQuestionIds,
      excludePrompts,
    });

    await getCollection('quiz_sessions').insertOne({
      _id: quiz.quizId,
      userId: req.user._id,
      careerId: quiz.careerId,
      careerTitle: quiz.careerTitle,
      focusSkill: quiz.focusSkill,
      difficulty: quiz.difficulty,
      aiProvider: quiz.aiProvider,
      questions: quiz.questions,
      submitted: false,
      createdAt: new Date().toISOString(),
    });

    return res.json({
      quizId: quiz.quizId,
      careerId: quiz.careerId,
      careerTitle: quiz.careerTitle,
      focusSkill: quiz.focusSkill,
      difficulty: quiz.difficulty,
      aiProvider: quiz.aiProvider,
      skillMatchNote: quiz.skillMatchNote || '',
      freshBreakdown: quiz.freshBreakdown || null,
      questions: quiz.questions.map((q) => ({
        id: q.id,
        skill: q.skill,
        difficulty: q.difficulty,
        question: q.question,
        options: q.options,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/submit', requireAuth, async (req, res, next) => {
  try {
    const { quizId, answers } = req.body || {};
    if (!quizId || !answers || typeof answers !== 'object') {
      return res.status(400).json({ error: 'Quiz ID and submitted answers are required.' });
    }

    const sessionsCol = getCollection('quiz_sessions');
    const session = await sessionsCol.findOne({ _id: quizId, userId: req.user._id });
    if (!session) {
      return res.status(404).json({ error: 'Quiz session not found.' });
    }
    if (session.submitted) {
      return res.status(400).json({ error: 'This quiz session has already been graded.' });
    }

    let correctCount = 0;
    const perSkillStats = new Map();
    const review = session.questions.map((q) => {
      const selectedRaw = answers[q.id];
      const selectedIndex = Number.isInteger(selectedRaw) ? selectedRaw : -1;
      const isCorrect = selectedIndex === q.correctIndex;
      if (isCorrect) correctCount += 1;

      if (!perSkillStats.has(q.skill)) {
        perSkillStats.set(q.skill, { skill: q.skill, correct: 0, total: 0 });
      }
      const stat = perSkillStats.get(q.skill);
      stat.total += 1;
      if (isCorrect) stat.correct += 1;

      return {
        id: q.id,
        skill: q.skill,
        difficulty: q.difficulty,
        question: q.question,
        options: q.options,
        selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const totalQuestions = session.questions.length;
    const scorePercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const weakAreas = [];
    const verifiedSkills = [];
    const skillBreakdown = [];

    for (const stat of perSkillStats.values()) {
      const pct = Math.round((stat.correct / stat.total) * 100);
      skillBreakdown.push({ ...stat, scorePercent: pct });
      if (pct >= 70) verifiedSkills.push(stat.skill);
      else weakAreas.push(stat.skill);
    }

    const resumesCol = getCollection('resumes');
    const resume = await resumesCol.findOne({ userId: req.user._id });
    const updatedSkills = (resume?.skills || []).map((s) => ({ ...s }));
    const now = new Date().toISOString();

    for (const sb of skillBreakdown) {
      const norm = normalizeSkillEntry(sb.skill);
      const canonical = norm?.name || sb.skill;
      const idx = updatedSkills.findIndex((s) => skillsMatch(s.name, canonical));

      if (sb.scorePercent >= 70) {
        const verifiedTarget = clampScore(Math.max(75, Math.round(70 + sb.scorePercent * 0.25)));
        if (idx >= 0) {
          const nextScore = Math.max(updatedSkills[idx].proficiencyScore, verifiedTarget);
          updatedSkills[idx] = {
            ...updatedSkills[idx],
            proficiencyScore: nextScore,
            level: scoreToLevel(nextScore),
            verified: true,
            lastAssessedAt: now,
          };
        } else {
          updatedSkills.push({
            name: canonical,
            category: norm?.category || 'Additional Skills',
            proficiencyScore: verifiedTarget,
            level: scoreToLevel(verifiedTarget),
            source: 'quiz',
            verified: true,
            lastAssessedAt: now,
          });
        }
      } else {
        const cappedScore = clampScore(Math.max(35, Math.round(sb.scorePercent * 0.8 + 15)));
        if (idx >= 0) {
          const adjusted = updatedSkills[idx].verified
            ? updatedSkills[idx].proficiencyScore
            : Math.min(updatedSkills[idx].proficiencyScore, Math.max(45, cappedScore));
          updatedSkills[idx] = {
            ...updatedSkills[idx],
            proficiencyScore: adjusted,
            level: scoreToLevel(adjusted),
            lastAssessedAt: now,
          };
        } else {
          updatedSkills.push({
            name: canonical,
            category: norm?.category || 'Additional Skills',
            proficiencyScore: cappedScore,
            level: scoreToLevel(cappedScore),
            source: 'quiz',
            verified: false,
            lastAssessedAt: now,
          });
        }
      }
    }

    await resumesCol.updateOne(
      { userId: req.user._id },
      { $set: { skills: updatedSkills, updatedAt: now } },
      { upsert: true }
    );

    await sessionsCol.updateOne({ _id: quizId }, { $set: { submitted: true, submittedAt: now } });

    const attemptRecord = await getCollection('quiz_attempts').insertOne({
      _id: `qa-${crypto.randomUUID().slice(0, 8)}`,
      userId: req.user._id,
      quizId,
      careerId: session.careerId,
      careerTitle: session.careerTitle,
      focusSkill: session.focusSkill,
      difficulty: session.difficulty,
      totalQuestions,
      correctCount,
      scorePercent,
      weakAreas,
      verifiedSkills,
      skillBreakdown,
      createdAt: now,
    });

    const state = await getSynchronizedStudentState(req.user, extractAiOverride(req));
    return res.json({
      result: {
        attempt: attemptRecord,
        review,
        weakAreas,
        verifiedSkills,
        skillBreakdown,
      },
      ...state,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
