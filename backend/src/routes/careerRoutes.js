import { Router } from 'express';
import { CAREERS_CATALOG, getCareerById } from '../data/careersCatalog.js';
import { getCollection } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { getSynchronizedStudentState, extractAiOverride } from '../services/studentStateService.js';
import { generatePersonalizedRoadmap } from '../services/aiService.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({ careers: CAREERS_CATALOG });
});

router.get('/:id', (req, res) => {
  const found = CAREERS_CATALOG.find((c) => c.id === req.params.id);
  if (!found) return res.status(404).json({ error: 'Career track not found.' });
  return res.json({ career: found });
});

router.post('/select', requireAuth, async (req, res, next) => {
  try {
    const { careerId, regenerateRoadmap = true } = req.body || {};
    const career = CAREERS_CATALOG.find((c) => c.id === careerId);
    if (!career) {
      return res.status(400).json({ error: 'Please select a valid career track.' });
    }

    const now = new Date().toISOString();
    const updatedUserRes = await getCollection('users').updateOne(
      { _id: req.user._id },
      { $set: { targetCareerId: career.id, updatedAt: now } }
    );
    const updatedUser = updatedUserRes.document;

    const roadmapsCol = getCollection('roadmaps');
    const existingRoadmap = await roadmapsCol.findOne({ userId: updatedUser._id, careerId: career.id });
    if (regenerateRoadmap || !existingRoadmap) {
      const resume = await getCollection('resumes').findOne({ userId: updatedUser._id });
      const aiOverride = extractAiOverride(req);
      const roadmapData = await generatePersonalizedRoadmap({
        student: updatedUser,
        studentSkills: resume?.skills || [],
        careerId: career.id,
        weeklyHours: updatedUser.weeklyStudyHours || 8,
        aiOverride,
      });
      await roadmapsCol.updateOne(
        { userId: updatedUser._id, careerId: career.id },
        { $set: { userId: updatedUser._id, ...roadmapData } },
        { upsert: true }
      );
    }

    const state = await getSynchronizedStudentState(updatedUser, extractAiOverride(req));
    return res.json({
      message: `Target career switched to ${getCareerById(career.id).title}.`,
      ...state,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
