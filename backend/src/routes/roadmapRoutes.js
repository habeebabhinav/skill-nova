import { Router } from 'express';
import { getCollection } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { generatePersonalizedRoadmap } from '../services/aiService.js';
import { applySkillBoost, clampScore, scoreToLevel } from '../services/readinessEngine.js';
import { extractAiOverride, getSynchronizedStudentState } from '../services/studentStateService.js';

const router = Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    let roadmap = await getCollection('roadmaps').findOne({
      userId: req.user._id,
      careerId: req.user.targetCareerId,
    });

    if (!roadmap && req.query.auto === 'true') {
      const resume = await getCollection('resumes').findOne({ userId: req.user._id });
      const generated = await generatePersonalizedRoadmap({
        student: req.user,
        studentSkills: resume?.skills || [],
        careerId: req.user.targetCareerId,
        weeklyHours: req.user.weeklyStudyHours || 8,
        aiOverride: extractAiOverride(req),
      });
      await getCollection('roadmaps').updateOne(
        { userId: req.user._id, careerId: req.user.targetCareerId },
        { $set: { userId: req.user._id, ...generated } },
        { upsert: true }
      );
      roadmap = await getCollection('roadmaps').findOne({
        userId: req.user._id,
        careerId: req.user.targetCareerId,
      });
    }

    return res.json({ roadmap });
  } catch (err) {
    return next(err);
  }
});

router.post('/generate', requireAuth, async (req, res, next) => {
  try {
    const weeklyHours = Math.max(2, Math.min(40, Number(req.body?.weeklyHours || req.user.weeklyStudyHours || 8)));
    const resume = await getCollection('resumes').findOne({ userId: req.user._id });
    const aiOverride = extractAiOverride(req);

    // Keep user's weeklyStudyHours synchronized when adjusted on Roadmap page
    let effectiveUser = req.user;
    if (weeklyHours !== req.user.weeklyStudyHours) {
      const updatedUserRes = await getCollection('users').updateOne(
        { _id: req.user._id },
        { $set: { weeklyStudyHours: weeklyHours, updatedAt: new Date().toISOString() } }
      );
      if (updatedUserRes?.document) effectiveUser = updatedUserRes.document;
    }

    const roadmapData = await generatePersonalizedRoadmap({
      student: effectiveUser,
      studentSkills: resume?.skills || [],
      careerId: effectiveUser.targetCareerId,
      weeklyHours,
      aiOverride,
    });

    await getCollection('roadmaps').updateOne(
      { userId: effectiveUser._id, careerId: effectiveUser.targetCareerId },
      { $set: { userId: effectiveUser._id, ...roadmapData } },
      { upsert: true }
    );

    const state = await getSynchronizedStudentState(effectiveUser, aiOverride);
    return res.json({
      message: `Generated personalized ${roadmapData.totalWeeks}-week ${roadmapData.careerTitle} roadmap.`,
      ...state,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/tasks/:taskId', requireAuth, async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const roadmapsCol = getCollection('roadmaps');
    const roadmap = await roadmapsCol.findOne({
      userId: req.user._id,
      careerId: req.user.targetCareerId,
    });

    if (!roadmap) {
      return res.status(404).json({ error: 'Roadmap not found. Please generate your roadmap first.' });
    }

    let foundTask = null;
    let previousCompleted = false;
    const nextCompleted = typeof req.body?.completed === 'boolean' ? req.body.completed : null;

    const updatedWeeks = roadmap.weeks.map((week) => ({
      ...week,
      tasks: week.tasks.map((task) => {
        if (task.id === taskId) {
          previousCompleted = Boolean(task.completed);
          const resolvedCompleted = nextCompleted !== null ? nextCompleted : !previousCompleted;
          foundTask = { ...task, completed: resolvedCompleted };
          return foundTask;
        }
        return task;
      }),
    }));

    if (!foundTask) {
      return res.status(404).json({ error: 'Roadmap task not found.' });
    }

    await roadmapsCol.updateOne(
      { userId: req.user._id, careerId: req.user.targetCareerId },
      { $set: { weeks: updatedWeeks, updatedAt: new Date().toISOString() } }
    );

    if (previousCompleted !== foundTask.completed && Array.isArray(foundTask.targetSkills)) {
      const resumesCol = getCollection('resumes');
      const resume = await resumesCol.findOne({ userId: req.user._id });
      let skills = resume?.skills || [];

      if (foundTask.completed) {
        skills = applySkillBoost(skills, foundTask.targetSkills, 12, { maxCap: 88, source: 'roadmap' });
      } else {
        const baselineMap = new Map(
          (resume?.baselineSkills || []).map((b) => [b.name.toLowerCase(), b.proficiencyScore])
        );
        skills = skills.map((sk) => {
          const matchesTarget = foundTask.targetSkills.some(
            (t) => t.toLowerCase() === sk.name.toLowerCase()
          );
          if (!matchesTarget || sk.verified) return sk;
          const floor = baselineMap.get(sk.name.toLowerCase()) ?? 35;
          const lowered = clampScore(Math.max(floor, sk.proficiencyScore - 12));
          return { ...sk, proficiencyScore: lowered, level: scoreToLevel(lowered) };
        });
      }

      await resumesCol.updateOne(
        { userId: req.user._id },
        { $set: { skills, updatedAt: new Date().toISOString() } },
        { upsert: true }
      );
    }

    const state = await getSynchronizedStudentState(req.user, extractAiOverride(req));
    return res.json({
      message: foundTask.completed
        ? `Completed "${foundTask.title}" and synced skill gains.`
        : `Marked "${foundTask.title}" as pending.`,
      ...state,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
