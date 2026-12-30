import express from 'express';
import crypto from 'node:crypto';
import { requireAuth } from '../middleware/auth.js';
import { getCollection } from '../db/database.js';
import { findModuleById } from '../data/learningCatalog.js';
import { skillsMatch } from '../data/skillTaxonomy.js';
import { applySkillBoost, clampScore, scoreToLevel } from '../services/readinessEngine.js';
import { extractAiOverride, getSynchronizedStudentState } from '../services/studentStateService.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const state = await getSynchronizedStudentState(req.user, extractAiOverride(req));
    return res.json({
      courses: state.courses,
      career: state.career,
      readiness: state.readiness,
    });
  } catch (err) {
    console.error('[Learn GET error]', err);
    return res.status(500).json({ error: 'Unable to load built-in learning courses.' });
  }
});

router.put('/modules/:moduleId/notes', requireAuth, async (req, res) => {
  try {
    const found = findModuleById(req.params.moduleId);
    if (!found) {
      return res.status(404).json({ error: 'Learning module not found.' });
    }
    const { course, module } = found;
    const labNotes = typeof req.body?.labNotes === 'string' ? req.body.labNotes.slice(0, 5000) : '';
    const userId = req.user._id;
    const progressCol = getCollection('learning_progress');
    const existing = await progressCol.findOne({ userId, courseId: course.id });
    const now = new Date().toISOString();

    await progressCol.updateOne(
      { userId, courseId: course.id },
      {
        $set: {
          userId,
          courseId: course.id,
          skill: course.skill,
          completedModuleIds: Array.isArray(existing?.completedModuleIds) ? existing.completedModuleIds : [],
          labNotesByModule: {
            ...(existing?.labNotesByModule || {}),
            [module.id]: labNotes,
          },
          updatedAt: now,
        },
      },
      { upsert: true }
    );

    const state = await getSynchronizedStudentState(req.user, extractAiOverride(req));
    return res.json({
      message: 'Practice lab notes saved.',
      ...state,
    });
  } catch (err) {
    console.error('[Learn Notes PUT error]', err);
    return res.status(500).json({ error: 'Unable to save practice lab notes.' });
  }
});

router.post('/modules/:moduleId/complete', requireAuth, async (req, res) => {
  try {
    const found = findModuleById(req.params.moduleId);
    if (!found) {
      return res.status(404).json({ error: 'Learning module not found.' });
    }

    const { course, module } = found;
    const userId = req.user._id;
    const progressCol = getCollection('learning_progress');
    const resumesCol = getCollection('resumes');
    const existing = await progressCol.findOne({ userId, courseId: course.id });
    const currentCompleted = Array.isArray(existing?.completedModuleIds) ? existing.completedModuleIds : [];
    const wasCompleted = currentCompleted.includes(module.id);

    const nextCompleted =
      typeof req.body?.completed === 'boolean' ? req.body.completed : !wasCompleted;

    const nextCompletedIds = nextCompleted
      ? Array.from(new Set([...currentCompleted, module.id]))
      : currentCompleted.filter((id) => id !== module.id);

    const labNotesByModule = { ...(existing?.labNotesByModule || {}) };
    if (typeof req.body?.labNotes === 'string') {
      labNotesByModule[module.id] = req.body.labNotes.slice(0, 5000);
    }

    const now = new Date().toISOString();
    await progressCol.updateOne(
      { userId, courseId: course.id },
      {
        $set: {
          userId,
          courseId: course.id,
          skill: course.skill,
          completedModuleIds: nextCompletedIds,
          labNotesByModule,
          updatedAt: now,
        },
      },
      { upsert: true }
    );

    const resume = await resumesCol.findOne({ userId });
    if (nextCompleted && !wasCompleted) {
      const updatedSkills = applySkillBoost(resume?.skills || [], [course.skill], 9, {
        maxCap: 88,
        source: 'learn_hub',
      });
      if (resume) {
        await resumesCol.updateOne({ userId }, { $set: { skills: updatedSkills, updatedAt: now } });
      } else {
        await resumesCol.insertOne({
          _id: `res-${crypto.randomUUID().slice(0, 8)}`,
          userId,
          fileName: 'Skill Nova Learning Profile',
          summary: 'Skills actively developed inside the Skill Nova interactive Learning Hub.',
          skills: updatedSkills,
          education: [],
          certifications: [],
          experience: [],
          projects: [],
          rawText: '',
          createdAt: now,
          updatedAt: now,
        });
      }
    } else if (!nextCompleted && wasCompleted && Array.isArray(resume?.skills)) {
      const nextSkills = [];
      for (const s of resume.skills) {
        if (skillsMatch(s.name, course.skill)) {
          if (s.verified) {
            nextSkills.push(s);
          } else if (s.source === 'learn_hub' && nextCompletedIds.length === 0) {
            // Drop skill only if it originated solely in Learn Hub and now has 0 completed modules
            continue;
          } else {
            const reverted = clampScore(Math.max(40, (s.proficiencyScore || 49) - 9));
            nextSkills.push({
              ...s,
              proficiencyScore: reverted,
              level: scoreToLevel(reverted),
              lastAssessedAt: now,
            });
          }
        } else {
          nextSkills.push(s);
        }
      }
      await resumesCol.updateOne({ userId }, { $set: { skills: nextSkills, updatedAt: now } });
    }

    const state = await getSynchronizedStudentState(req.user, extractAiOverride(req));
    return res.json({
      message: nextCompleted
        ? `Completed "${module.title}" — ${course.skill} skill proficiency boosted!`
        : `Marked "${module.title}" as incomplete.`,
      ...state,
    });
  } catch (err) {
    console.error('[Learn Module Complete error]', err);
    return res.status(500).json({ error: 'Unable to update module completion state.' });
  }
});

export default router;
