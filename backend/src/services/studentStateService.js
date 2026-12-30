import { config } from '../config.js';
import { getCollection } from '../db/database.js';
import { getCareerById } from '../data/careersCatalog.js';
import { buildCoursesWithProgress } from '../data/learningCatalog.js';
import { computeReadinessScore } from './readinessEngine.js';
import {
  assessResumeQuality,
  generateDashboardNextSteps,
  recommendProjectsForStudent,
} from './aiService.js';
import { sanitizeUser } from '../middleware/auth.js';

export function extractAiOverride(req) {
  const provider = req.headers['x-ai-provider'];
  const apiKey = req.headers['x-ai-key'];
  if ((provider === 'gemini' || provider === 'openai') && typeof apiKey === 'string' && apiKey.trim().length > 10) {
    return { provider, apiKey: apiKey.trim() };
  }
  return null;
}

export function getActiveAiStatus(aiOverride = null) {
  if (aiOverride?.provider === 'gemini') return { mode: 'external', provider: `Gemini (${config.geminiModel})` };
  if (aiOverride?.provider === 'openai') return { mode: 'external', provider: `OpenAI (${config.openaiModel})` };
  if (config.geminiApiKey) return { mode: 'external', provider: `Gemini (${config.geminiModel})` };
  if (config.openaiApiKey) return { mode: 'external', provider: `OpenAI (${config.openaiModel})` };
  return { mode: 'builtin', provider: 'Skill Nova Built-in AI Engine' };
}

export async function getSynchronizedStudentState(user, aiOverride = null) {
  const userId = user._id;
  const career = getCareerById(user.targetCareerId);

  const [resume, roadmap, quizAttempts, projectProgress, learningProgress] = await Promise.all([
    getCollection('resumes').findOne({ userId }),
    getCollection('roadmaps').findOne({ userId, careerId: career.id }),
    getCollection('quiz_attempts').find({ userId }, { sort: { createdAt: -1 } }),
    getCollection('project_progress').find({ userId }),
    getCollection('learning_progress').find({ userId }),
  ]);

  const studentSkills = resume?.skills || [];
  const readiness = computeReadinessScore({
    studentSkills,
    careerId: career.id,
    quizAttempts,
    roadmap,
    projectProgress,
  });

  const projects = recommendProjectsForStudent({
    student: user,
    studentSkills,
    careerId: career.id,
    projectProgress,
  });

  const nextSteps = generateDashboardNextSteps({
    resume,
    careerId: career.id,
    readiness,
    roadmap,
    quizAttempts,
    projects,
  });

  const courses = buildCoursesWithProgress({
    gapAnalysis: readiness.gapAnalysis,
    progressDocs: learningProgress,
  });

  const resumeQuality = assessResumeQuality(resume, career.id);

  return {
    user: sanitizeUser(user),
    career,
    resume,
    resumeQuality,
    roadmap,
    quizAttempts,
    projectProgress,
    projects,
    courses,
    readiness,
    nextSteps,
    aiStatus: getActiveAiStatus(aiOverride),
  };
}
