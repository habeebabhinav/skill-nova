import { Router } from 'express';
import { PROJECT_CATALOG } from '../data/projectCatalog.js';
import { requireAuth } from '../middleware/auth.js';
import { runReadinessSimulation } from '../services/readinessEngine.js';
import { extractAiOverride, getSynchronizedStudentState } from '../services/studentStateService.js';

const router = Router();

router.get('/dashboard', requireAuth, async (req, res, next) => {
  try {
    const state = await getSynchronizedStudentState(req.user, extractAiOverride(req));
    return res.json(state);
  } catch (err) {
    return next(err);
  }
});

router.get('/skill-gaps', requireAuth, async (req, res, next) => {
  try {
    const state = await getSynchronizedStudentState(req.user, extractAiOverride(req));
    return res.json({
      career: state.career,
      gapAnalysis: state.readiness.gapAnalysis,
      overallScore: state.readiness.overallScore,
      studentSkills: state.resume?.skills || [],
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/simulator', requireAuth, async (req, res, next) => {
  try {
    const state = await getSynchronizedStudentState(req.user, extractAiOverride(req));
    const {
      taskIds = [],
      projectIds = [],
      simulatedQuizTargets = [],
    } = req.body || {};

    const simulation = runReadinessSimulation({
      baselineSkills: state.resume?.baselineSkills || [],
      currentSkills: state.resume?.skills || [],
      careerId: state.career.id,
      quizAttempts: state.quizAttempts,
      roadmap: state.roadmap,
      projectProgress: state.projectProgress,
      projectCatalog: PROJECT_CATALOG,
      simulation: {
        taskIds: Array.isArray(taskIds) ? taskIds : [],
        projectIds: Array.isArray(projectIds) ? projectIds : [],
        simulatedQuizTargets: Array.isArray(simulatedQuizTargets) ? simulatedQuizTargets : [],
      },
    });

    return res.json({
      career: state.career,
      roadmap: state.roadmap,
      projects: state.projects,
      simulation,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
