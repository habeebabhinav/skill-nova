import { Router } from 'express';
import { getCollection } from '../db/database.js';
import { PROJECT_CATALOG } from '../data/projectCatalog.js';
import { requireAuth } from '../middleware/auth.js';
import { applySkillBoost } from '../services/readinessEngine.js';
import { extractAiOverride, getSynchronizedStudentState } from '../services/studentStateService.js';

const router = Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const state = await getSynchronizedStudentState(req.user, extractAiOverride(req));
    return res.json({
      projects: state.projects,
      career: state.career,
      readiness: state.readiness,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:projectId', requireAuth, async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const catalogProject = PROJECT_CATALOG.find((p) => p.id === projectId);
    if (!catalogProject) {
      return res.status(404).json({ error: 'Project blueprint not found.' });
    }

    const { status, repoUrl, notes } = req.body || {};
    const validStatuses = ['not_started', 'in_progress', 'completed'];
    if (status !== undefined && !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid project status. Use not_started, in_progress, or completed.' });
    }

    const progressCol = getCollection('project_progress');
    const existing = await progressCol.findOne({ userId: req.user._id, projectId });
    const nextStatus = status ?? existing?.status ?? 'not_started';
    const now = new Date().toISOString();

    let boostApplied = Boolean(existing?.boostApplied);

    if (nextStatus === 'completed' && !boostApplied) {
      const resumesCol = getCollection('resumes');
      const resume = await resumesCol.findOne({ userId: req.user._id });
      const boostedSkills = applySkillBoost(resume?.skills || [], catalogProject.targetSkills, 16, {
        maxCap: 92,
        source: 'project',
      });
      await resumesCol.updateOne(
        { userId: req.user._id },
        { $set: { skills: boostedSkills, updatedAt: now } },
        { upsert: true }
      );
      boostApplied = true;
    }

    await progressCol.updateOne(
      { userId: req.user._id, projectId },
      {
        $set: {
          userId: req.user._id,
          projectId,
          status: nextStatus,
          repoUrl: repoUrl !== undefined ? String(repoUrl).trim() : existing?.repoUrl || '',
          notes: notes !== undefined ? String(notes).trim() : existing?.notes || '',
          boostApplied,
          updatedAt: now,
        },
      },
      { upsert: true }
    );

    const state = await getSynchronizedStudentState(req.user, extractAiOverride(req));
    return res.json({
      message:
        nextStatus === 'completed'
          ? `Marked "${catalogProject.title}" completed and upgraded ${catalogProject.targetSkills.slice(0, 3).join(', ')} skills.`
          : `Updated project "${catalogProject.title}" status to ${nextStatus.replace('_', ' ')}.`,
      ...state,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
