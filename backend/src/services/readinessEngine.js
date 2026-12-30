import { normalizeSkillEntry, skillsMatch } from '../data/skillTaxonomy.js';
import { getCareerById } from '../data/careersCatalog.js';

export const READINESS_WEIGHTS = {
  skills: 0.5,
  quiz: 0.2,
  roadmap: 0.15,
  projects: 0.15,
};

export function clampScore(val, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function levelToDefaultScore(level) {
  switch (String(level || '').toLowerCase()) {
    case 'advanced':
    case 'expert':
      return 85;
    case 'intermediate':
      return 68;
    case 'beginner':
    default:
      return 45;
  }
}

export function scoreToLevel(score) {
  if (score >= 78) return 'advanced';
  if (score >= 55) return 'intermediate';
  return 'beginner';
}

export function findStudentSkill(studentSkills = [], requiredSkill) {
  for (const s of studentSkills) {
    if (skillsMatch(s.name, requiredSkill.name, requiredSkill.aliases || [])) {
      return s;
    }
  }
  return null;
}

export function computeSkillGapAnalysis(studentSkills = [], careerId) {
  const career = getCareerById(careerId);
  const comparisons = [];
  const matchedSkills = [];
  const weakSkills = [];
  const missingSkills = [];

  let totalWeight = 0;
  let weightedCoverage = 0;

  for (const req of career.requiredSkills) {
    const matched = findStudentSkill(studentSkills, req);
    const currentScore = matched ? clampScore(matched.proficiencyScore ?? levelToDefaultScore(matched.level)) : 0;
    const gap = Math.max(0, req.targetProficiency - currentScore);
    const ratio = req.targetProficiency > 0 ? Math.min(1, currentScore / req.targetProficiency) : 1;

    totalWeight += req.weight;
    weightedCoverage += req.weight * ratio * 100;

    let status = 'missing';
    if (currentScore >= req.targetProficiency) {
      status = 'matched';
    } else if (currentScore > 0) {
      status = 'weak';
    }

    const priorityScore = Math.round(req.weight * gap);

    const entry = {
      name: req.name,
      category: req.category,
      importance: req.importance,
      weight: req.weight,
      targetProficiency: req.targetProficiency,
      currentScore,
      gap,
      status,
      verified: Boolean(matched?.verified),
      source: matched?.source || null,
      priorityScore,
      description: req.description,
      resources: req.resources || [],
      studentSkillName: matched?.name || null,
    };

    comparisons.push(entry);
    if (status === 'matched') matchedSkills.push(entry);
    else if (status === 'weak') weakSkills.push(entry);
    else missingSkills.push(entry);
  }

  const prioritizedGaps = [...missingSkills, ...weakSkills].sort((a, b) => {
    if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
    return b.weight - a.weight;
  });

  const categoryMap = new Map();
  for (const item of comparisons) {
    if (!categoryMap.has(item.category)) {
      categoryMap.set(item.category, {
        category: item.category,
        total: 0,
        matched: 0,
        weak: 0,
        missing: 0,
        avgCurrent: 0,
        avgTarget: 0,
      });
    }
    const cat = categoryMap.get(item.category);
    cat.total += 1;
    cat[item.status] += 1;
    cat.avgCurrent += item.currentScore;
    cat.avgTarget += item.targetProficiency;
  }

  const categoryBreakdown = Array.from(categoryMap.values()).map((c) => ({
    ...c,
    avgCurrent: Math.round(c.avgCurrent / c.total),
    avgTarget: Math.round(c.avgTarget / c.total),
  }));

  const coverageScore = totalWeight > 0 ? Math.round(weightedCoverage / totalWeight) : 0;

  return {
    careerId: career.id,
    careerTitle: career.title,
    coverageScore,
    totalRequired: comparisons.length,
    matchedCount: matchedSkills.length,
    weakCount: weakSkills.length,
    missingCount: missingSkills.length,
    matchedSkills,
    weakSkills,
    missingSkills,
    prioritizedGaps,
    comparisons,
    categoryBreakdown,
  };
}

export function getReadinessTier(score) {
  if (score >= 85) return { label: 'Job-Ready', color: 'emerald', description: 'Strong mastery verified across core skills, quizzes, and projects.' };
  if (score >= 70) return { label: 'Interview-Ready', color: 'indigo', description: 'Well-prepared for technical interviews; polish remaining weak areas.' };
  if (score >= 50) return { label: 'Developing', color: 'blue', description: 'Solid foundation in place; focus on high-priority missing skills and projects.' };
  return { label: 'Emerging', color: 'amber', description: 'Early stage for this role; follow your personalized roadmap step by step.' };
}

export function computeReadinessScore({
  studentSkills = [],
  careerId,
  quizAttempts = [],
  roadmap = null,
  projectProgress = [],
}) {
  const gapAnalysis = computeSkillGapAnalysis(studentSkills, careerId);
  const skillsComponent = gapAnalysis.coverageScore;

  const careerAttempts = quizAttempts.filter((a) => !careerId || a.careerId === careerId || a.careerId === 'general');
  const effectiveAttempts = careerAttempts.length > 0 ? careerAttempts : quizAttempts;
  const avgQuizAccuracy =
    effectiveAttempts.length > 0
      ? effectiveAttempts.reduce((acc, a) => acc + (a.scorePercent || 0), 0) / effectiveAttempts.length
      : 0;
  const verifiedSkillsCount = gapAnalysis.comparisons.filter((c) => c.verified).length;
  const verificationFactor = Math.min(1, Math.max(effectiveAttempts.length > 0 ? 0.55 : 0, verifiedSkillsCount / 3));
  const quizComponent = Math.round(avgQuizAccuracy * verificationFactor);

  const allTasks = roadmap?.weeks?.flatMap((w) => w.tasks || []) || [];
  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter((t) => t.completed).length;
  const roadmapComponent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const targetProjects = 3;
  const completedProjects = projectProgress.filter((p) => p.status === 'completed').length;
  const inProgressProjects = projectProgress.filter((p) => p.status === 'in_progress').length;
  const projectPoints = Math.min(targetProjects, completedProjects + inProgressProjects * 0.3);
  const projectsComponent = Math.round((projectPoints / targetProjects) * 100);

  const overallScore = Math.round(
    skillsComponent * READINESS_WEIGHTS.skills +
      quizComponent * READINESS_WEIGHTS.quiz +
      roadmapComponent * READINESS_WEIGHTS.roadmap +
      projectsComponent * READINESS_WEIGHTS.projects
  );

  return {
    overallScore,
    tier: getReadinessTier(overallScore),
    gapAnalysis,
    components: {
      skills: {
        label: 'Skill Match & Proficiency',
        weight: READINESS_WEIGHTS.skills,
        weightPercent: 50,
        score: skillsComponent,
        weightedContribution: Number((skillsComponent * READINESS_WEIGHTS.skills).toFixed(1)),
        detail: `${gapAnalysis.matchedCount} matched, ${gapAnalysis.weakCount} weak, ${gapAnalysis.missingCount} missing`,
      },
      quiz: {
        label: 'Skill Verification Quizzes',
        weight: READINESS_WEIGHTS.quiz,
        weightPercent: 20,
        score: quizComponent,
        weightedContribution: Number((quizComponent * READINESS_WEIGHTS.quiz).toFixed(1)),
        avgAccuracy: Math.round(avgQuizAccuracy),
        attemptsCount: effectiveAttempts.length,
        verifiedSkillsCount,
        detail:
          effectiveAttempts.length > 0
            ? `${Math.round(avgQuizAccuracy)}% avg across ${effectiveAttempts.length} quiz(zes), ${verifiedSkillsCount} skill(s) verified`
            : 'No verification quizzes completed yet',
      },
      roadmap: {
        label: 'Roadmap Execution',
        weight: READINESS_WEIGHTS.roadmap,
        weightPercent: 15,
        score: roadmapComponent,
        weightedContribution: Number((roadmapComponent * READINESS_WEIGHTS.roadmap).toFixed(1)),
        completedTasks,
        totalTasks,
        detail: totalTasks > 0 ? `${completedTasks}/${totalTasks} roadmap tasks completed` : 'No roadmap generated yet',
      },
      projects: {
        label: 'Applied Gap Projects',
        weight: READINESS_WEIGHTS.projects,
        weightPercent: 15,
        score: projectsComponent,
        weightedContribution: Number((projectsComponent * READINESS_WEIGHTS.projects).toFixed(1)),
        completedProjects,
        inProgressProjects,
        targetProjects,
        detail: `${completedProjects}/${targetProjects} core projects completed`,
      },
    },
    criteria: [
      { metric: 'Skill Coverage & Proficiency', weight: '50%', rule: 'Weighted average of current vs. required benchmark proficiency across career skills (critical=3x, high=2x, important=1x).' },
      { metric: 'Skill Verification Quizzes', weight: '20%', rule: 'Average quiz accuracy scaled by verification breadth (full multiplier reached at 3+ quiz-verified career skills).' },
      { metric: 'Personalized Roadmap Progress', weight: '15%', rule: 'Percentage of weekly roadmap learning tasks & hands-on activities marked completed.' },
      { metric: 'Gap-Bridging Projects', weight: '15%', rule: 'Portfolio projects completed toward closing missing skills (3 completed projects = 100%, in-progress = 30% partial credit).' },
    ],
  };
}

export function applySkillBoost(studentSkills = [], targetSkillNames = [], boostAmount = 12, options = {}) {
  const updated = studentSkills.map((s) => ({ ...s }));
  const maxCap = options.maxCap ?? 92;
  const markVerified = options.markVerified ?? false;
  const source = options.source ?? 'roadmap';

  for (const rawSkillName of targetSkillNames) {
    const canonical = normalizeSkillEntry(rawSkillName)?.name || rawSkillName;
    const idx = updated.findIndex((s) => skillsMatch(s.name, canonical));
    if (idx >= 0) {
      const nextScore = clampScore(Math.min(maxCap, Math.max(updated[idx].proficiencyScore || 45, 35) + boostAmount));
      updated[idx] = {
        ...updated[idx],
        proficiencyScore: nextScore,
        level: scoreToLevel(nextScore),
        verified: updated[idx].verified || markVerified,
        lastAssessedAt: new Date().toISOString(),
      };
    } else {
      const initialScore = clampScore(Math.min(maxCap, 40 + boostAmount));
      const norm = normalizeSkillEntry(canonical);
      updated.push({
        name: norm?.name || canonical,
        category: norm?.category || 'Additional Skills',
        proficiencyScore: initialScore,
        level: scoreToLevel(initialScore),
        source,
        verified: markVerified,
        lastAssessedAt: new Date().toISOString(),
      });
    }
  }

  return updated;
}

export function runReadinessSimulation({
  baselineSkills = [],
  currentSkills = [],
  careerId,
  quizAttempts = [],
  roadmap = null,
  projectProgress = [],
  projectCatalog = [],
  simulation = {},
}) {
  const {
    taskIds = [],
    projectIds = [],
    simulatedQuizTargets = [],
  } = simulation;

  const baseline = computeReadinessScore({
    studentSkills: baselineSkills.length > 0 ? baselineSkills : currentSkills,
    careerId,
    quizAttempts: [],
    roadmap: roadmap
      ? { ...roadmap, weeks: roadmap.weeks.map((w) => ({ ...w, tasks: w.tasks.map((t) => ({ ...t, completed: false })) })) }
      : null,
    projectProgress: [],
  });

  const current = computeReadinessScore({
    studentSkills: currentSkills,
    careerId,
    quizAttempts,
    roadmap,
    projectProgress,
  });

  let simSkills = currentSkills.map((s) => ({ ...s }));
  const simRoadmap = roadmap
    ? {
        ...roadmap,
        weeks: roadmap.weeks.map((w) => ({
          ...w,
          tasks: w.tasks.map((t) => {
            const newlyChecked = !t.completed && taskIds.includes(t.id);
            if (newlyChecked) {
              simSkills = applySkillBoost(simSkills, t.targetSkills || [], 14, { maxCap: 85, source: 'roadmap' });
            }
            return { ...t, completed: t.completed || newlyChecked };
          }),
        })),
      }
    : null;

  const simProjectProgress = [...projectProgress.map((p) => ({ ...p }))];
  for (const pid of projectIds) {
    const existing = simProjectProgress.find((p) => p.projectId === pid);
    const catalogProj = projectCatalog.find((p) => p.id === pid);
    if ((!existing || existing.status !== 'completed') && catalogProj) {
      simSkills = applySkillBoost(simSkills, catalogProj.targetSkills || [], 18, { maxCap: 92, source: 'project' });
      if (existing) {
        existing.status = 'completed';
      } else {
        simProjectProgress.push({ projectId: pid, status: 'completed' });
      }
    }
  }

  const simQuizAttempts = [...quizAttempts];
  for (const qSim of simulatedQuizTargets) {
    if (!qSim?.skill) continue;
    const targetScore = clampScore(qSim.score ?? 85);
    const idx = simSkills.findIndex((s) => skillsMatch(s.name, qSim.skill));
    if (idx >= 0) {
      const updatedScore = Math.max(simSkills[idx].proficiencyScore, targetScore);
      simSkills[idx] = {
        ...simSkills[idx],
        proficiencyScore: updatedScore,
        level: scoreToLevel(updatedScore),
        verified: targetScore >= 70,
      };
    } else {
      const norm = normalizeSkillEntry(qSim.skill);
      simSkills.push({
        name: norm?.name || qSim.skill,
        category: norm?.category || 'Additional Skills',
        proficiencyScore: targetScore,
        level: scoreToLevel(targetScore),
        source: 'quiz',
        verified: targetScore >= 70,
      });
    }
    simQuizAttempts.push({
      careerId,
      focusSkill: qSim.skill,
      scorePercent: targetScore,
      simulated: true,
    });
  }

  const simulated = computeReadinessScore({
    studentSkills: simSkills,
    careerId,
    quizAttempts: simQuizAttempts,
    roadmap: simRoadmap,
    projectProgress: simProjectProgress,
  });

  const skillComparison = simulated.gapAnalysis.comparisons.map((simComp, i) => {
    const baseComp = baseline.gapAnalysis.comparisons[i];
    const currComp = current.gapAnalysis.comparisons[i];
    return {
      skill: simComp.name,
      category: simComp.category,
      importance: simComp.importance,
      targetProficiency: simComp.targetProficiency,
      baselineScore: baseComp?.currentScore ?? 0,
      currentScore: currComp?.currentScore ?? 0,
      simulatedScore: simComp.currentScore,
      currentStatus: currComp?.status ?? 'missing',
      simulatedStatus: simComp.status,
      gainFromBaseline: (currComp?.currentScore ?? 0) - (baseComp?.currentScore ?? 0),
      simulatedGain: simComp.currentScore - (currComp?.currentScore ?? 0),
    };
  });

  return {
    baseline,
    current,
    simulated,
    deltas: {
      baselineToCurrent: current.overallScore - baseline.overallScore,
      currentToSimulated: simulated.overallScore - current.overallScore,
      baselineToSimulated: simulated.overallScore - baseline.overallScore,
    },
    skillComparison,
    remainingGapsAfterSimulation: simulated.gapAnalysis.prioritizedGaps,
  };
}
