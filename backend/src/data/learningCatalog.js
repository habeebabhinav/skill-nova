import { DATA_AI_COURSES } from './learningCatalogData.js';
import { WEB_SYS_COURSES } from './learningCatalogWebSys.js';
import { skillsMatch } from './skillTaxonomy.js';

export const LEARNING_COURSES = [...DATA_AI_COURSES, ...WEB_SYS_COURSES];

export function getCourseBySkillName(skillName) {
  if (!skillName) return null;
  return LEARNING_COURSES.find((c) => skillsMatch(c.skill, skillName)) || null;
}

export function findModuleById(moduleId) {
  for (const course of LEARNING_COURSES) {
    const mod = course.modules.find((m) => m.id === moduleId);
    if (mod) return { course, module: mod };
  }
  return null;
}

export function buildCoursesWithProgress({ gapAnalysis, progressDocs = [] }) {
  const progressMap = new Map(progressDocs.map((p) => [p.courseId, p]));
  const comparisons = gapAnalysis?.comparisons || [];

  const enriched = LEARNING_COURSES.map((course) => {
    const gapItem = comparisons.find((c) => skillsMatch(c.name, course.skill));
    const saved = progressMap.get(course.id);
    const completedModuleIds = Array.isArray(saved?.completedModuleIds) ? saved.completedModuleIds : [];
    const totalModules = course.modules.length;
    const completedCount = course.modules.filter((m) => completedModuleIds.includes(m.id)).length;
    const progressPercent = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;

    return {
      ...course,
      isCareerRequired: Boolean(gapItem),
      gapStatus: gapItem?.status || 'elective', // 'missing' | 'weak' | 'matched' | 'elective'
      importance: gapItem?.importance || null,
      priorityScore: gapItem?.priorityScore || 0,
      currentScore: gapItem?.currentScore ?? null,
      targetProficiency: gapItem?.targetProficiency ?? null,
      verified: Boolean(gapItem?.verified),
      completedModuleIds,
      completedCount,
      totalModules,
      progressPercent,
      modules: course.modules.map((m) => ({
        ...m,
        completed: completedModuleIds.includes(m.id),
        labNotes: saved?.labNotesByModule?.[m.id] || '',
      })),
    };
  });

  // Sort: career missing/weak gaps first by priorityScore, then matched career skills, then electives
  const statusOrder = { missing: 0, weak: 1, matched: 2, elective: 3 };
  enriched.sort((a, b) => {
    if (statusOrder[a.gapStatus] !== statusOrder[b.gapStatus]) {
      return statusOrder[a.gapStatus] - statusOrder[b.gapStatus];
    }
    return (b.priorityScore || 0) - (a.priorityScore || 0);
  });

  return enriched;
}
