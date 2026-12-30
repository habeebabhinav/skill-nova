import crypto from 'node:crypto';
import { config } from '../config.js';
import { SKILL_TAXONOMY, normalizeSkillEntry, skillsMatch } from '../data/skillTaxonomy.js';
import { getCareerById } from '../data/careersCatalog.js';
import { QUIZ_QUESTIONS } from '../data/quizBank.js';
import { PROJECT_CATALOG } from '../data/projectCatalog.js';
import { computeSkillGapAnalysis, scoreToLevel } from './readinessEngine.js';
import { generateDynamicQuestionsForSkills, normalizePrompt } from './dynamicQuestionService.js';

function makeId(prefix = 'id') {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

async function callExternalLLM({ systemPrompt, userPrompt, aiOverride = null }) {
  const provider = aiOverride?.provider || (config.geminiApiKey ? 'gemini' : config.openaiApiKey ? 'openai' : null);
  const apiKey =
    aiOverride?.apiKey ||
    (provider === 'gemini' ? config.geminiApiKey : provider === 'openai' ? config.openaiApiKey : '');

  if (!provider || !apiKey) {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);

  try {
    if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });
      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`Gemini API HTTP ${response.status}: ${errBody.slice(0, 200)}`);
      }
      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) throw new Error('Empty response from Gemini API');
      return { provider: `Gemini (${config.geminiModel})`, data: JSON.parse(rawText) };
    }

    if (provider === 'openai') {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: config.openaiModel,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`OpenAI API HTTP ${response.status}: ${errBody.slice(0, 200)}`);
      }
      const data = await response.json();
      const rawText = data?.choices?.[0]?.message?.content;
      if (!rawText) throw new Error('Empty response from OpenAI API');
      return { provider: `OpenAI (${config.openaiModel})`, data: JSON.parse(rawText) };
    }

    return null;
  } finally {
    clearTimeout(timeout);
  }
}

const SECTION_PATTERNS = [
  { key: 'summary', regex: /^(summary|professional summary|profile|objective|about me)\s*:?$/i },
  { key: 'skills', regex: /^(skills|technical skills|core competencies|tech stack|technologies|tools)\s*:?$/i },
  { key: 'education', regex: /^(education|academic background|academics|qualifications)\s*:?$/i },
  { key: 'certifications', regex: /^(certifications|certificates|licenses|credentials|courses)\s*:?$/i },
  { key: 'experience', regex: /^(experience|work experience|employment|internships|professional experience)\s*:?$/i },
  { key: 'projects', regex: /^(projects|academic projects|personal projects|key projects|portfolio)\s*:?$/i },
];

function splitSections(rawText) {
  const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
  const sections = {
    header: [],
    summary: [],
    skills: [],
    education: [],
    certifications: [],
    experience: [],
    projects: [],
  };

  let current = 'header';
  for (const line of lines) {
    const cleanHeading = line.replace(/[:\-–—|]+$/, '').trim();
    const matched = SECTION_PATTERNS.find((p) => p.regex.test(cleanHeading));
    if (matched) {
      current = matched.key;
      continue;
    }
    const inlineMatch = line.match(/^(summary|skills|technical skills|education|certifications|experience|projects)\s*:\s*(.+)$/i);
    if (inlineMatch) {
      const heading = inlineMatch[1].toLowerCase();
      if (heading.includes('skill')) current = 'skills';
      else if (heading.includes('edu')) current = 'education';
      else if (heading.includes('cert')) current = 'certifications';
      else if (heading.includes('exp')) current = 'experience';
      else if (heading.includes('proj')) current = 'projects';
      else current = 'summary';
      sections[current].push(inlineMatch[2].trim());
      continue;
    }
    sections[current].push(line);
  }

  return sections;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractSkillsFromText(rawText, sections) {
  const lowerFull = rawText.toLowerCase();
  const skillsSectionText = sections.skills.join(' ').toLowerCase();
  const expAndProjText = [...sections.experience, ...sections.projects].join(' ').toLowerCase();
  const foundMap = new Map();

  for (const entry of SKILL_TAXONOMY) {
    const candidates = [entry.name, ...entry.aliases];
    let hitCount = 0;
    let inSkillsList = false;
    let inPracticalWork = false;

    for (const term of candidates) {
      const pattern = new RegExp(`(^|[^a-z0-9+])${escapeRegex(term.toLowerCase())}([^a-z0-9+]|$)`, 'gi');
      const fullMatches = lowerFull.match(pattern);
      if (fullMatches) {
        hitCount += fullMatches.length;
        if (pattern.test(skillsSectionText)) inSkillsList = true;
        if (pattern.test(expAndProjText)) inPracticalWork = true;
      }
    }

    if (hitCount > 0) {
      let score = 55;
      if (inSkillsList) score += 8;
      if (inPracticalWork) score += 12;
      if (hitCount >= 3) score += 8;
      if (/(senior|architected|led|production|3\+\s*years|4\+\s*years)/i.test(rawText) && inPracticalWork) {
        score += 7;
      } else if (/(learning|beginner|familiar|introductory|coursework)/i.test(rawText) && !inPracticalWork) {
        score = Math.min(score, 50);
      }

      score = Math.max(40, Math.min(88, score));
      foundMap.set(entry.name, {
        name: entry.name,
        category: entry.category,
        proficiencyScore: score,
        level: scoreToLevel(score),
        source: 'resume',
        verified: false,
      });
    }
  }

  for (const line of sections.skills) {
    const tokens = line.split(/[,|•;/]+/).map((t) => t.replace(/^[-*]\s*/, '').trim());
    for (const token of tokens) {
      if (token.length < 2 || token.length > 36) continue;
      if (/^(languages|frameworks|tools|databases|libraries|platforms)$/i.test(token)) continue;
      const norm = normalizeSkillEntry(token);
      if (norm && !foundMap.has(norm.name)) {
        foundMap.set(norm.name, {
          name: norm.name,
          category: norm.category,
          proficiencyScore: 60,
          level: 'intermediate',
          source: 'resume',
          verified: false,
        });
      }
    }
  }

  return Array.from(foundMap.values());
}

function extractEducationEntries(lines) {
  if (!lines.length) return [];
  const entries = [];
  for (const line of lines) {
    const clean = line.replace(/^[•\-*]\s*/, '').trim();
    if (clean.length < 6) continue;
    const gpaMatch = clean.match(/GPA\s*:?\s*([0-9]\.[0-9]{1,2}(?:\s*\/\s*[0-9]\.?[0-9]?)?)/i);
    const periodMatch = clean.match(/((?:19|20)\d{2}\s*[–\-—to]+\s*(?:(?:19|20)\d{2}|present|expected)|(?:19|20)\d{2})/i);
    const parts = clean.split(/\s*[—–\-|]\s*/);

    entries.push({
      id: makeId('edu'),
      degree: parts[0]?.trim() || clean,
      institution: parts[1]?.replace(/\(.*?\)/g, '').trim() || 'University / Institution',
      period: periodMatch ? periodMatch[1].trim() : '',
      gpa: gpaMatch ? gpaMatch[1].trim() : '',
    });
  }
  return entries;
}

function extractCertifications(lines) {
  return lines
    .map((l) => l.replace(/^[•\-*]\s*/, '').trim())
    .filter((l) => l.length >= 5)
    .map((line) => {
      const yearMatch = line.match(/((?:19|20)\d{2})/);
      const parts = line.split(/\s*[—–\-|(]\s*/);
      return {
        id: makeId('cert'),
        name: parts[0].trim(),
        issuer: parts[1] ? parts[1].replace(/\)/g, '').trim() : 'Verified Issuer',
        year: yearMatch ? yearMatch[1] : '',
      };
    });
}

function extractExperience(lines, knownSkills) {
  if (!lines.length) return [];
  const entries = [];
  for (const line of lines) {
    const clean = line.replace(/^[•\-*]\s*/, '').trim();
    if (clean.length < 8) continue;

    const hasHeaderShape = /\s[—–\-|]\s/.test(clean) || /:/.test(clean.slice(0, 90));
    if (!hasHeaderShape && entries.length > 0) {
      entries[entries.length - 1].highlights += ` ${clean}`;
      continue;
    }

    const [headPart, ...rest] = clean.split(/:\s+/);
    const headSegments = headPart.split(/\s*[—–\-|]\s*/);
    const role = headSegments[0]?.trim() || clean;
    const companyRaw = headSegments[1]?.trim() || 'Organization';
    const durationMatch = headPart.match(/\(([^)]*(?:20\d{2}|present|summer|fall|spring|months)[^)]*)\)/i);
    const company = companyRaw.replace(/\([^)]*\)/g, '').trim();
    const highlights = rest.join(': ').trim() || clean;

    const detectedTech = knownSkills
      .filter((sk) => highlights.toLowerCase().includes(sk.name.toLowerCase()))
      .map((sk) => sk.name)
      .slice(0, 6);

    entries.push({
      id: makeId('exp'),
      role,
      company: company || 'Organization',
      duration: durationMatch ? durationMatch[1].trim() : headSegments[2]?.trim() || 'Recent',
      highlights,
      technologies: detectedTech,
    });
  }
  return entries;
}

function extractProjects(lines, knownSkills) {
  if (!lines.length) return [];
  const entries = [];
  for (const line of lines) {
    const clean = line.replace(/^[•\-*]\s*/, '').trim();
    if (clean.length < 8) continue;
    const [headPart, ...rest] = clean.split(/:\s+/);
    const parenTechMatch = headPart.match(/\(([^)]+)\)/);
    const title = headPart.replace(/\([^)]+\)/g, '').trim();
    const description = rest.join(': ').trim() || clean;

    let technologies = [];
    if (parenTechMatch) {
      technologies = parenTechMatch[1]
        .split(/[,/]+/)
        .map((t) => normalizeSkillEntry(t.trim())?.name || t.trim())
        .filter(Boolean);
    } else {
      technologies = knownSkills
        .filter((sk) => clean.toLowerCase().includes(sk.name.toLowerCase()))
        .map((sk) => sk.name)
        .slice(0, 6);
    }

    entries.push({
      id: makeId('rproj'),
      title,
      description,
      technologies: Array.from(new Set(technologies)),
    });
  }
  return entries;
}

function parseResumeDeterministically(rawText) {
  const sections = splitSections(rawText);
  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = rawText.match(/(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);

  const headerLines = sections.header.filter((l) => !l.includes('@') && !l.match(/^\+?\d/));
  const candidateName = headerLines[0] && headerLines[0].length <= 60 ? headerLines[0] : '';
  const headline = headerLines[1] && headerLines[1].length <= 100 ? headerLines[1] : '';

  const skills = extractSkillsFromText(rawText, sections);
  const education = extractEducationEntries(sections.education);
  const certifications = extractCertifications(sections.certifications);
  const experience = extractExperience(sections.experience, skills);
  const projects = extractProjects(sections.projects, skills);

  const summary =
    sections.summary.join(' ').trim() ||
    (skills.length > 0
      ? `Candidate with demonstrated skills in ${skills.slice(0, 5).map((s) => s.name).join(', ')}.`
      : 'Resume uploaded and parsed cleanly.');

  return {
    candidateName,
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneMatch ? phoneMatch[0] : '',
    headline,
    summary,
    skills,
    education,
    certifications,
    experience,
    projects,
  };
}

export async function analyzeResumeWithAI({ rawText, targetCareerId, aiOverride = null }) {
  const career = getCareerById(targetCareerId);
  const deterministic = parseResumeDeterministically(rawText);

  const externalResult = await callExternalLLM({
    aiOverride,
    systemPrompt: `You are Skill Nova's precision resume extractor. Parse the resume into valid JSON with keys:
candidateName (string), email (string), phone (string), headline (string), summary (string),
skills (array of {name, category, level: "beginner"|"intermediate"|"advanced", proficiencyScore: 35-95}),
education (array of {degree, institution, period, gpa}),
certifications (array of {name, issuer, year}),
experience (array of {role, company, duration, highlights, technologies: string[]}),
projects (array of {title, description, technologies: string[]}),
aiInsights (string: 2 concise sentences analyzing strengths & gaps for ${career.title}).
Normalize tech names cleanly (e.g. "React", "SQL", "Python", "Node.js & Express", "Pandas & NumPy").`,
    userPrompt: `Target career: ${career.title}\n\nResume Text:\n${rawText.slice(0, 12000)}`,
  }).catch((err) => {
    console.warn('[AI] External resume analysis fallback:', err.message);
    return null;
  });

  if (externalResult?.data) {
    const ext = externalResult.data;
    const normalizedSkills = (Array.isArray(ext.skills) ? ext.skills : deterministic.skills).map((sk) => {
      const norm = normalizeSkillEntry(sk.name);
      const score = Math.max(30, Math.min(95, Number(sk.proficiencyScore) || 65));
      return {
        name: norm?.name || sk.name,
        category: norm?.category || sk.category || 'Additional Skills',
        proficiencyScore: score,
        level: scoreToLevel(score),
        source: 'resume',
        verified: false,
      };
    });

    const uniqueSkills = [];
    for (const s of normalizedSkills) {
      if (!uniqueSkills.some((u) => skillsMatch(u.name, s.name))) {
        uniqueSkills.push(s);
      }
    }

    return {
      ...deterministic,
      ...ext,
      skills: uniqueSkills,
      education: (ext.education || deterministic.education).map((e) => ({ id: makeId('edu'), ...e })),
      certifications: (ext.certifications || deterministic.certifications).map((c) => ({ id: makeId('cert'), ...c })),
      experience: (ext.experience || deterministic.experience).map((x) => ({ id: makeId('exp'), ...x })),
      projects: (ext.projects || deterministic.projects).map((p) => ({ id: makeId('rproj'), ...p })),
      aiProvider: externalResult.provider,
    };
  }

  const gap = computeSkillGapAnalysis(deterministic.skills, career.id);
  const topMissing = gap.prioritizedGaps.slice(0, 3).map((g) => g.name);
  const aiInsights =
    gap.matchedCount > 0
      ? `Strong foundation in ${gap.matchedSkills.slice(0, 3).map((m) => m.name).join(', ')} for ${career.title} (${gap.coverageScore}% skill match). Highest-impact next focus areas: ${topMissing.join(', ') || 'advanced verification & projects'}.`
      : `Extracted ${deterministic.skills.length} skills from your resume. Focusing first on ${topMissing.join(', ')} will rapidly build ${career.title} readiness.`;

  return {
    ...deterministic,
    aiInsights,
    aiProvider: 'Skill Nova Built-in AI Engine',
  };
}

export async function generatePersonalizedRoadmap({
  student,
  studentSkills,
  careerId,
  weeklyHours = 8,
  aiOverride = null,
}) {
  const career = getCareerById(careerId);
  const gapAnalysis = computeSkillGapAnalysis(studentSkills, career.id);
  const gaps = gapAnalysis.prioritizedGaps;
  const focusQueue = gaps.length > 0 ? gaps : gapAnalysis.comparisons.slice(0, 4);

  const totalWeeks = Math.min(6, Math.max(4, Math.ceil(focusQueue.length / 1.5)));
  const hoursPerWeek = Math.max(4, Math.min(30, Number(weeklyHours) || 8));

  const weeks = [];
  for (let w = 0; w < totalWeeks; w++) {
    const primaryGap = focusQueue[w % focusQueue.length];
    const secondaryGap = focusQueue[(w + totalWeeks) % focusQueue.length];
    const targetSkills = Array.from(new Set([primaryGap.name, secondaryGap?.name].filter(Boolean)));
    const isCapstoneWeek = w === totalWeeks - 1;

    const statusLabel = primaryGap.status === 'missing' ? 'Close Critical Gap' : primaryGap.status === 'weak' ? 'Strengthen Weak Skill' : 'Mastery & Verification';
    const weekTitle = isCapstoneWeek
      ? `Week ${w + 1}: Portfolio Integration & ${career.title} Verification`
      : `Week ${w + 1}: ${primaryGap.name} (${statusLabel})`;

    const primaryHours = Math.max(2, Math.round(hoursPerWeek * 0.4));
    const practiceHours = Math.max(2, Math.round(hoursPerWeek * 0.35));
    const labHours = Math.max(1, hoursPerWeek - primaryHours - practiceHours);

    const resources = [
      ...(primaryGap.resources || []),
      ...(secondaryGap && secondaryGap.name !== primaryGap.name ? (secondaryGap.resources || []).slice(0, 1) : []),
    ];

    const tasks = [
      {
        id: makeId('task'),
        title: `Master core concepts of ${primaryGap.name}`,
        type: 'Learning',
        estimatedHours: primaryHours,
        objective: primaryGap.description,
        practicalActivity: `Study core patterns in ${primaryGap.name} and write concise reference notes covering real interview scenarios.`,
        targetSkills: [primaryGap.name],
        completed: false,
      },
      {
        id: makeId('task'),
        title: isCapstoneWeek
          ? `Complete timed Skill Verification Quiz for ${targetSkills.join(' & ')}`
          : `Hands-on Lab: Build a focused ${primaryGap.name} exercise`,
        type: 'Practice',
        estimatedHours: practiceHours,
        objective: `Raise ${primaryGap.name} proficiency from ${primaryGap.currentScore}% toward the ${primaryGap.targetProficiency}% benchmark.`,
        practicalActivity: isCapstoneWeek
          ? `Take the Skill Verification Quiz in Skill Nova and review explanations for any missed concepts.`
          : `Implement 3 real-world exercises applying ${primaryGap.name} cleanly with error handling and documentation.`,
        targetSkills,
        completed: false,
      },
      {
        id: makeId('task'),
        title:
          secondaryGap && secondaryGap.name !== primaryGap.name
            ? `Integrate ${primaryGap.name} with ${secondaryGap.name}`
            : `Mini-Deliverable: Publish ${primaryGap.name} work to GitHub`,
        type: 'Project Activity',
        estimatedHours: labHours,
        objective: `Apply ${targetSkills.join(' + ')} in a realistic ${career.title} workflow.`,
        practicalActivity: `Create a reproducible repo or notebook demonstrating ${targetSkills.join(' and ')} on realistic sample inputs.`,
        targetSkills,
        completed: false,
      },
    ];

    weeks.push({
      weekNumber: w + 1,
      title: weekTitle,
      focusSkills: targetSkills,
      estimatedHours: hoursPerWeek,
      objective: isCapstoneWeek
        ? `Synthesize ${targetSkills.join(', ')} into verified readiness for ${career.title} interviews.`
        : `Bridge your ${primaryGap.status} ${primaryGap.name} gap (${primaryGap.currentScore}% → ${primaryGap.targetProficiency}% target).`,
      resources,
      tasks,
    });
  }

  let aiProvider = 'Skill Nova Built-in AI Engine';

  const external = await callExternalLLM({
    aiOverride,
    systemPrompt: `You are Skill Nova's Career Coach. Customize the weekly roadmap descriptions & practical activities for a ${student.experienceLevel || 'beginner'} student aiming for ${career.title}.
Return valid JSON: { "summary": string, "weekNotes": [ { "weekNumber": number, "objective": string, "practicalActivities": string[] } ] }`,
    userPrompt: `Current coverage: ${gapAnalysis.coverageScore}%. Priority gaps: ${focusQueue.slice(0, 5).map((g) => `${g.name} (${g.currentScore}/${g.targetProficiency}, ${g.status})`).join('; ')}. Weekly hours: ${hoursPerWeek}. Weeks count: ${weeks.length}.`,
  }).catch(() => null);

  if (external?.data?.weekNotes) {
    aiProvider = external.provider;
    for (const note of external.data.weekNotes) {
      const w = weeks.find((wk) => wk.weekNumber === note.weekNumber);
      if (w) {
        if (note.objective) w.objective = note.objective;
        if (Array.isArray(note.practicalActivities)) {
          w.tasks.forEach((t, idx) => {
            if (note.practicalActivities[idx]) t.practicalActivity = note.practicalActivities[idx];
          });
        }
      }
    }
  }

  return {
    careerId: career.id,
    careerTitle: career.title,
    weeklyHours: hoursPerWeek,
    totalWeeks: weeks.length,
    summary:
      external?.data?.summary ||
      `${totalWeeks}-week personalized roadmap for ${career.title} prioritizing ${focusQueue.slice(0, 3).map((g) => g.name).join(', ')} at ${hoursPerWeek} hrs/week.`,
    aiProvider,
    generatedAt: new Date().toISOString(),
    weeks,
  };
}

export async function generateAdaptiveQuiz({
  student,
  studentSkills,
  careerId,
  focusSkill = 'auto',
  difficulty = 'adaptive',
  count = 6,
  aiOverride = null,
  excludeQuestionIds = new Set(),
  excludePrompts = new Set(),
}) {
  const career = getCareerById(careerId);
  const gapAnalysis = computeSkillGapAnalysis(studentSkills, career.id);
  const requestedCount = Math.max(4, Math.min(10, Number(count) || 6));

  let targetSkillNames = [];
  if (focusSkill && focusSkill !== 'auto') {
    targetSkillNames = [normalizeSkillEntry(focusSkill)?.name || focusSkill];
  } else {
    targetSkillNames = [
      ...gapAnalysis.prioritizedGaps.map((g) => g.name),
      ...gapAnalysis.matchedSkills.filter((m) => !m.verified).map((m) => m.name),
      ...career.requiredSkills.map((r) => r.name),
    ];
  }
  const uniqueTargetSkills = Array.from(new Set(targetSkillNames));

  const isUnseen = (q) =>
    !excludeQuestionIds.has(q.id) && !excludePrompts.has(normalizePrompt(q.question));

  const unseenStatic = QUIZ_QUESTIONS.filter(isUnseen);

  let pool = unseenStatic.filter((q) => uniqueTargetSkills.some((sk) => skillsMatch(q.skill, sk)));
  const primarySkillCount = pool.length;
  let paddedWithRelated = false;

  const effectiveDiff = difficulty === 'adaptive' ? (student?.experienceLevel || 'intermediate') : difficulty;
  const scoredPool = pool.map((q) => {
    let score = 0;
    const skillRank = uniqueTargetSkills.findIndex((s) => skillsMatch(s, q.skill));
    if (skillRank >= 0) score += Math.max(5, 30 - skillRank * 3);
    if (q.difficulty === effectiveDiff) score += 15;
    else if (effectiveDiff === 'intermediate' && q.difficulty !== 'advanced') score += 6;
    score += Math.random() * 6;
    return { q, score };
  });

  scoredPool.sort((a, b) => b.score - a.score);
  let selected = scoredPool.slice(0, requestedCount).map((s) => s.q);
  const staticFreshCount = selected.length;

  // Fill remaining slots with dynamic non-repeating generated questions for exact target skills
  let dynamicCount = 0;
  if (selected.length < requestedCount) {
    const combinedSeen = new Set(excludePrompts);
    for (const q of selected) combinedSeen.add(normalizePrompt(q.question));

    const dynNeeded = requestedCount - selected.length;
    const dynQs = generateDynamicQuestionsForSkills({
      targetSkills: uniqueTargetSkills,
      difficulty: effectiveDiff,
      count: dynNeeded,
      excludePrompts: combinedSeen,
    });
    dynamicCount = dynQs.length;
    selected = [...selected, ...dynQs];
  }

  // Fallback: only if still short (edge case), include unseen career-level questions
  if (selected.length < requestedCount) {
    paddedWithRelated = true;
    const allCareerSkillNames = career.requiredSkills.map((r) => r.name);
    const pickedIds = new Set(selected.map((q) => q.id));
    const extra = unseenStatic.filter(
      (q) => !pickedIds.has(q.id) && allCareerSkillNames.some((sk) => skillsMatch(q.skill, sk))
    );
    selected = [...selected, ...extra.slice(0, requestedCount - selected.length)];
  }

  let aiProvider = 'Skill Nova Non-Repeatable AI Engine';

  const recentAvoidList = Array.from(excludePrompts).slice(-12);
  const external = await callExternalLLM({
    aiOverride,
    systemPrompt: `You generate rigorous technical multiple-choice quiz questions for ${career.title} candidates.
Return JSON: { "questions": [ { "skill": string, "difficulty": "beginner"|"intermediate"|"advanced", "question": string, "options": [string, string, string, string], "correctIndex": 0|1|2|3, "explanation": string } ] }.
Use exact skill names from: ${uniqueTargetSkills.slice(0, 6).join(', ')}. Never repeat any prior question stems.`,
    userPrompt: `Generate ${requestedCount} unique MCQ questions targeting ${uniqueTargetSkills.slice(0, 4).join(', ')} at ${effectiveDiff} level.${
      recentAvoidList.length > 0 ? ` Avoid repeating concepts/wording from: ${recentAvoidList.join(' | ')}` : ''
    }`,
  }).catch(() => null);

  if (external?.data?.questions && Array.isArray(external.data.questions)) {
    const valid = external.data.questions.filter(
      (q) =>
        q &&
        typeof q.question === 'string' &&
        !excludePrompts.has(normalizePrompt(q.question)) &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        Number.isInteger(q.correctIndex) &&
        q.correctIndex >= 0 &&
        q.correctIndex <= 3 &&
        typeof q.explanation === 'string'
    );
    if (valid.length >= 4) {
      aiProvider = external.provider;
      selected = valid.slice(0, requestedCount).map((q) => ({
        id: makeId('aiq'),
        skill: normalizeSkillEntry(q.skill)?.name || q.skill,
        difficulty: q.difficulty || effectiveDiff,
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      }));
    }
  }

  const skillMatchNote =
    focusSkill !== 'auto' && paddedWithRelated
      ? `Includes ${primarySkillCount + dynamicCount} ${uniqueTargetSkills[0]} question(s) plus ${Math.max(0, selected.length - primarySkillCount - dynamicCount)} related ${career.title} question(s).`
      : '';

  return {
    quizId: makeId('quiz'),
    careerId: career.id,
    careerTitle: career.title,
    focusSkill: focusSkill === 'auto' ? 'Adaptive Skill Gaps' : uniqueTargetSkills[0],
    difficulty: effectiveDiff,
    aiProvider,
    skillMatchNote,
    freshBreakdown: {
      staticFreshCount,
      dynamicCount,
      previouslySeenCount: excludeQuestionIds.size,
    },
    questions: selected,
  };
}

export function recommendProjectsForStudent({ student, studentSkills, careerId, projectProgress = [] }) {
  const career = getCareerById(careerId);
  const gapAnalysis = computeSkillGapAnalysis(studentSkills, career.id);
  const missingMap = new Map(gapAnalysis.missingSkills.map((g) => [g.name.toLowerCase(), g]));
  const weakMap = new Map(gapAnalysis.weakSkills.map((g) => [g.name.toLowerCase(), g]));
  const studentLevel = String(student?.experienceLevel || 'intermediate').toLowerCase();

  const ranked = PROJECT_CATALOG.map((proj) => {
    const isCareerMatch = proj.careerIds.includes(career.id);
    const missingCovered = [];
    const weakCovered = [];
    let gapImpactScore = isCareerMatch ? 40 : 10;

    for (const sk of proj.targetSkills) {
      const lower = sk.toLowerCase();
      if (missingMap.has(lower)) {
        const g = missingMap.get(lower);
        missingCovered.push(g.name);
        gapImpactScore += g.weight * 14;
      } else if (weakMap.has(lower)) {
        const g = weakMap.get(lower);
        weakCovered.push(g.name);
        gapImpactScore += g.weight * 9;
      }
    }

    const diffLower = proj.difficulty.toLowerCase();
    if (diffLower === studentLevel) gapImpactScore += 10;
    else if (studentLevel === 'beginner' && diffLower === 'intermediate') gapImpactScore += 5;

    const progress = projectProgress.find((p) => p.projectId === proj.id);
    const allBridged = [...missingCovered, ...weakCovered];
    const whyRecommended =
      allBridged.length > 0
        ? `Directly bridges ${allBridged.length} skill gap(s) for ${career.title}: ${allBridged.join(', ')}.`
        : isCareerMatch
          ? `Strengthens applied ${career.title} portfolio depth across ${proj.requiredTechnologies.slice(0, 3).join(', ')}.`
          : `Cross-functional project expanding ${proj.requiredTechnologies.slice(0, 3).join(', ')}.`;

    return {
      ...proj,
      isCareerMatch,
      gapImpactScore: Math.min(100, Math.round(gapImpactScore)),
      missingSkillsCovered: missingCovered,
      weakSkillsCovered: weakCovered,
      allGapSkillsCovered: allBridged,
      whyRecommended,
      status: progress?.status || 'not_started',
      repoUrl: progress?.repoUrl || '',
      notes: progress?.notes || '',
      updatedAt: progress?.updatedAt || null,
    };
  });

  ranked.sort((a, b) => {
    if (a.isCareerMatch !== b.isCareerMatch) return a.isCareerMatch ? -1 : 1;
    return b.gapImpactScore - a.gapImpactScore;
  });

  return ranked;
}

export function generateDashboardNextSteps({
  resume,
  careerId,
  readiness,
  roadmap,
  quizAttempts = [],
  projects = [],
}) {
  const career = getCareerById(careerId);
  const steps = [];
  const gaps = readiness.gapAnalysis.prioritizedGaps;

  if (!resume || (resume.skills || []).length === 0) {
    steps.push({
      id: 'step-upload-resume',
      priority: 'Critical',
      title: 'Upload & Analyze Your PDF Resume',
      reason: 'Start by extracting your current skills, projects, and experience so Skill Nova can detect exact learning gaps.',
      route: '/resume',
      cta: 'Go to Resume Analyzer',
    });
  }

  if (gaps.length > 0) {
    const topGap = gaps[0];
    steps.push({
      id: 'step-top-gap',
      priority: topGap.importance === 'critical' ? 'Critical' : 'High',
      title: `Close ${topGap.name} Gap (${topGap.currentScore}% → ${topGap.targetProficiency}%)`,
      reason: `${topGap.name} is your highest-weighted gap for ${career.title}. Complete the built-in course modules right inside Skill Nova to boost readiness.`,
      route: `/learn?skill=${encodeURIComponent(topGap.name)}`,
      cta: `Learn ${topGap.name} Here`,
    });
  }

  if (!roadmap) {
    steps.push({
      id: 'step-generate-roadmap',
      priority: 'High',
      title: `Generate Your ${career.title} Weekly Roadmap`,
      reason: 'Get a week-by-week learning plan with curated resources and practical exercises matched to your missing skills.',
      route: '/roadmap',
      cta: 'Build Career Roadmap',
    });
  } else {
    const nextTask = roadmap.weeks.flatMap((w) => w.tasks.map((t) => ({ ...t, weekNumber: w.weekNumber }))).find((t) => !t.completed);
    if (nextTask) {
      steps.push({
        id: 'step-next-task',
        priority: 'High',
        title: `Complete Week ${nextTask.weekNumber}: ${nextTask.title}`,
        reason: `Finish this ${nextTask.estimatedHours}h activity to strengthen ${nextTask.targetSkills.join(', ')} and raise roadmap progress.`,
        route: '/roadmap',
        cta: 'Open Roadmap',
      });
    }
  }

  const unverifiedCore = readiness.gapAnalysis.comparisons.find((c) => !c.verified && c.currentScore > 0);
  if (quizAttempts.length === 0 || unverifiedCore) {
    const skillTarget = unverifiedCore?.name || gaps[0]?.name || career.requiredSkills[0]?.name;
    steps.push({
      id: 'step-verify-quiz',
      priority: 'Medium',
      title: `Verify ${skillTarget} with a Skill Quiz`,
      reason: 'Passing adaptive verification quizzes earns verified skill badges and unlocks up to 20% of your Career Readiness Score.',
      route: '/quiz',
      cta: 'Take Skill Quiz',
    });
  }

  const nextProject = projects.find((p) => p.status !== 'completed');
  if (nextProject) {
    steps.push({
      id: 'step-project',
      priority: 'Medium',
      title: `Build: ${nextProject.title}`,
      reason: nextProject.whyRecommended,
      route: '/projects',
      cta: 'View Project Blueprint',
    });
  }

  return steps.slice(0, 4);
}

/**
 * Evaluates resume strength & ATS readiness for the student's target career.
 */
export function assessResumeQuality(resume, careerId) {
  const career = getCareerById(careerId);
  const skills = resume?.skills || [];
  const gap = computeSkillGapAnalysis(skills, career.id);
  const issues = [];
  const strengths = [];
  let score = 0;

  // 1. Headline & Summary (20 pts)
  const summaryLen = (resume?.summary || '').trim().length;
  if (summaryLen >= 90) {
    score += 15;
    strengths.push('Clear professional summary present.');
  } else if (summaryLen >= 30) {
    score += 8;
    issues.push('Professional summary is too brief or generic; expand with target role & measurable strengths.');
  } else {
    issues.push('Missing a professional summary tailored to your target career.');
  }

  if ((resume?.headline || '').trim().length >= 8) {
    score += 5;
  } else {
    issues.push(`Missing a concise role headline targeting ${career.title}.`);
  }

  // 2. Skill Match & Breadth (30 pts)
  if (skills.length >= 6) {
    score += 12;
    strengths.push(`${skills.length} technical skills detected and structured.`);
  } else if (skills.length >= 2) {
    score += 6;
    issues.push('Skill list is thin — include relevant tools, languages, and frameworks you know.');
  } else {
    issues.push('Almost no technical skills detected on the resume.');
  }
  score += Math.round((gap.coverageScore / 100) * 18);
  if (gap.coverageScore < 55) {
    issues.push(`Low keyword alignment (${gap.coverageScore}%) with ${career.title} requirements.`);
  } else {
    strengths.push(`Good skill alignment (${gap.coverageScore}%) for ${career.title}.`);
  }

  // 3. Experience Impact & Bullets (25 pts)
  const exp = resume?.experience || [];
  if (exp.length > 0) {
    score += 12;
    const hasMetrics = exp.some((e) => /(\d+%|\d+\+|\$\d+|reduced|improved|built|designed|automated|led)/i.test(e.highlights || ''));
    if (hasMetrics) {
      score += 13;
      strengths.push('Experience includes strong action verbs or measurable outcomes.');
    } else {
      score += 5;
      issues.push('Experience descriptions lack action verbs and quantifiable impact metrics (%, time saved, scale).');
    }
  } else {
    issues.push('No work, internship, or campus experience listed yet.');
  }

  // 4. Projects & Education (25 pts)
  const projects = resume?.projects || [];
  if (projects.length >= 2) {
    score += 15;
    strengths.push(`${projects.length} portfolio projects listed on resume.`);
  } else if (projects.length === 1) {
    score += 8;
    issues.push('Add at least 1 more practical project showcasing missing career technologies.');
  } else {
    issues.push('No projects listed — projects are essential for student & entry-level tech hiring.');
  }

  if ((resume?.education || []).length > 0) {
    score += 10;
  } else {
    issues.push('Education background is missing.');
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const rating = finalScore >= 78 ? 'Strong' : finalScore >= 52 ? 'Fair' : 'Needs Work';

  return {
    score: finalScore,
    rating,
    needsAiRewrite: finalScore < 78 || issues.length >= 2,
    issues,
    strengths,
  };
}

/**
 * Generates an AI-enhanced, ATS-friendly improved resume based on the student's real profile & career gaps.
 */
export async function generateImprovedResume({ resume, user, careerId, gapAnalysis, projects = [], aiOverride = null }) {
  const career = getCareerById(careerId);
  const qualityBefore = assessResumeQuality(resume, career.id);
  const currentSkills = resume?.skills || [];
  const topMatchedNames = gapAnalysis.matchedSkills.map((s) => s.name);
  const topExistingNames = currentSkills.map((s) => s.name);
  const highlightedSkills = Array.from(new Set([...topMatchedNames, ...topExistingNames])).slice(0, 6);

  const eduLine = resume?.education?.[0]
    ? `${resume.education[0].degree || 'Computer Science / Tech student'}${resume.education[0].institution ? ` at ${resume.education[0].institution}` : ''}`
    : user?.university
      ? `student at ${user.university}`
      : 'motivated technology candidate';

  const deterministicHeadline = `${career.title} Candidate | ${highlightedSkills.slice(0, 4).join(' • ') || career.coreTools.slice(0, 4).join(' • ')}`;
  const deterministicSummary =
    highlightedSkills.length > 0
      ? `Results-driven ${eduLine} targeting ${career.title} roles. Experienced in ${highlightedSkills.slice(0, 4).join(', ')} with hands-on project delivery and continuous skill verification. Focused on building reliable, measurable solutions using ${career.coreTools.slice(0, 3).join(', ')}.`
      : `Motivated ${eduLine} transitioning into ${career.title} roles. Actively mastering ${career.coreTools.slice(0, 4).join(', ')} through structured hands-on projects and verified technical assessments.`;

  const polishBullet = (text, fallbackTech = []) => {
    const clean = String(text || '').trim();
    if (!clean) {
      return `Delivered practical ${career.title} tasks utilizing ${fallbackTech.join(', ') || career.coreTools.slice(0, 2).join(', ')}, improving workflow consistency and reliability.`;
    }
    const startsWithVerb = /^(built|developed|designed|implemented|automated|analyzed|engineered|created|led|optimized|trained|cleaned|deployed)/i.test(clean);
    let enhanced = startsWithVerb ? clean : `Developed and delivered ${clean.charAt(0).toLowerCase()}${clean.slice(1)}`;
    if (!/[.!?]$/.test(enhanced)) enhanced += '.';
    if (!/\d/.test(enhanced)) {
      enhanced += ' Documented workflows cleanly and validated accuracy against project benchmarks.';
    }
    return enhanced;
  };

  let improvedExperience = (resume?.experience || []).map((exp) => ({
    ...exp,
    role: exp.role || `${career.title} Contributor`,
    company: exp.company || 'Academic / Team Initiative',
    duration: exp.duration || 'Recent',
    highlights: polishBullet(exp.highlights, exp.technologies),
    technologies: exp.technologies?.length ? exp.technologies : highlightedSkills.slice(0, 3),
  }));

  let improvedProjects = (resume?.projects || []).map((proj) => ({
    ...proj,
    title: proj.title || `${career.title} Capstone Project`,
    description: polishBullet(proj.description, proj.technologies),
    technologies: proj.technologies?.length ? proj.technologies : highlightedSkills.slice(0, 3),
  }));

  // If the student has fewer than 2 projects on their resume, convert completed/top recommended projects into polished project entries
  if (improvedProjects.length < 2) {
    const candidateProjects = projects
      .filter((p) => p.status === 'completed' || p.status === 'in_progress' || p.isCareerMatch)
      .slice(0, 2 - improvedProjects.length);
    for (const cp of candidateProjects) {
      if (!improvedProjects.some((p) => p.title.toLowerCase() === cp.title.toLowerCase())) {
        improvedProjects.push({
          id: makeId('rproj'),
          title: cp.status === 'completed' ? cp.title : `${cp.title} (Portfolio Build)`,
          description: cp.description,
          technologies: cp.requiredTechnologies.slice(0, 4),
        });
      }
    }
  }

  let improvedEducation = [...(resume?.education || [])];
  if (improvedEducation.length === 0 && (user?.university || user?.graduationYear)) {
    improvedEducation.push({
      id: makeId('edu'),
      degree: 'Undergraduate / Technical Degree Program',
      institution: user.university || 'University',
      period: user.graduationYear ? `Expected ${user.graduationYear}` : '',
      gpa: '',
    });
  }

  const improvementsMade = [];
  if ((resume?.summary || '').trim().length < 90) improvementsMade.push(`Generated an ATS-friendly Professional Summary tailored to ${career.title}.`);
  if ((resume?.headline || '').trim().length < 8) improvementsMade.push(`Added a crisp role-targeted headline (${deterministicHeadline}).`);
  if ((resume?.experience || []).length > 0) improvementsMade.push('Strengthened experience descriptions with strong action verbs and outcome framing.');
  if ((resume?.projects || []).length < improvedProjects.length) improvementsMade.push('Added career-aligned portfolio project blueprints to eliminate blank project sections.');
  else if (improvedProjects.length > 0) improvementsMade.push('Polished project descriptions to highlight technologies and measurable results.');

  let finalDraft = {
    candidateName: resume?.candidateName || user?.name || 'Student Candidate',
    email: resume?.email || user?.email || '',
    phone: resume?.phone || '',
    headline: deterministicHeadline,
    summary: deterministicSummary,
    skills: currentSkills.length > 0
      ? currentSkills
      : career.coreTools.slice(0, 4).map((name) => ({
          ...normalizeSkillEntry(name),
          proficiencyScore: 45,
          level: 'beginner',
          source: 'manual',
          verified: false,
        })),
    education: improvedEducation,
    certifications: resume?.certifications || [],
    experience: improvedExperience,
    projects: improvedProjects,
  };

  let aiProvider = 'Skill Nova Built-in AI Engine';

  const external = await callExternalLLM({
    aiOverride,
    systemPrompt: `You are Skill Nova's Executive Resume Writer. Rewrite and strengthen the student's existing resume for ${career.title} WITHOUT inventing fake employers or fake degrees.
Return valid JSON: { "headline": string, "summary": string, "experienceHighlights": string[], "projectDescriptions": string[], "improvementsMade": string[] }.`,
    userPrompt: `Current Resume JSON:\n${JSON.stringify({
      headline: resume?.headline,
      summary: resume?.summary,
      skills: highlightedSkills,
      education: improvedEducation,
      experience: improvedExperience,
      projects: improvedProjects,
    })}`,
  }).catch(() => null);

  if (external?.data?.summary) {
    aiProvider = external.provider;
    finalDraft.headline = external.data.headline || finalDraft.headline;
    finalDraft.summary = external.data.summary;
    if (Array.isArray(external.data.experienceHighlights)) {
      finalDraft.experience = finalDraft.experience.map((e, i) => ({
        ...e,
        highlights: external.data.experienceHighlights[i] || e.highlights,
      }));
    }
    if (Array.isArray(external.data.projectDescriptions)) {
      finalDraft.projects = finalDraft.projects.map((p, i) => ({
        ...p,
        description: external.data.projectDescriptions[i] || p.description,
      }));
    }
    if (Array.isArray(external.data.improvementsMade) && external.data.improvementsMade.length > 0) {
      improvementsMade.splice(0, improvementsMade.length, ...external.data.improvementsMade);
    }
  }

  const qualityAfter = assessResumeQuality(finalDraft, career.id);

  return {
    qualityBefore,
    qualityAfter,
    improvedResume: finalDraft,
    improvementsMade,
    aiProvider,
  };
}
