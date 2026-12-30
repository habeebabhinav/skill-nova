import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import { config } from '../config.js';
import { getCollection } from '../db/database.js';
import { normalizeSkillEntry } from '../data/skillTaxonomy.js';
import { requireAuth } from '../middleware/auth.js';
import {
  extractTextFromPdfBuffer,
  generateResumePdfFromData,
  generateSampleResumePdf,
} from '../services/pdfService.js';
import { analyzeResumeWithAI, generateImprovedResume } from '../services/aiService.js';
import { levelToDefaultScore, scoreToLevel } from '../services/readinessEngine.js';
import { extractAiOverride, getSynchronizedStudentState } from '../services/studentStateService.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadBytes },
});

function handleMulterUpload(req, res) {
  return new Promise((resolve, reject) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          const e = new Error('Resume PDF exceeds the 10 MB size limit. Please upload a smaller file.');
          e.statusCode = 400;
          return reject(e);
        }
        return reject(err);
      }
      return resolve();
    });
  });
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const resume = await getCollection('resumes').findOne({ userId: req.user._id });
    return res.json({ resume });
  } catch (err) {
    return next(err);
  }
});

router.get('/sample/:preset', async (req, res, next) => {
  try {
    const { buffer, fileName } = await generateSampleResumePdf(req.params.preset);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.send(buffer);
  } catch (err) {
    return next(err);
  }
});

router.post('/upload', requireAuth, async (req, res, next) => {
  try {
    await handleMulterUpload(req, res);

    if (!req.file) {
      return res.status(400).json({ error: 'No resume file uploaded. Please choose a PDF resume.' });
    }

    const originalName = req.file.originalname || 'resume.pdf';
    if (!originalName.toLowerCase().endsWith('.pdf') && req.file.mimetype !== 'application/pdf') {
      return res.status(400).json({ error: 'Invalid file type. Please upload a .pdf file.' });
    }

    const { text, pageCount } = await extractTextFromPdfBuffer(req.file.buffer);
    const aiOverride = extractAiOverride(req);
    const analyzed = await analyzeResumeWithAI({
      rawText: text,
      targetCareerId: req.user.targetCareerId,
      aiOverride,
    });

    const now = new Date().toISOString();
    const existingResume = await getCollection('resumes').findOne({ userId: req.user._id });

    const existingVerifiedMap = new Map(
      (existingResume?.skills || []).filter((s) => s.verified).map((s) => [s.name.toLowerCase(), s])
    );

    const mergedSkills = (analyzed.skills || []).map((sk) => {
      const verifiedPrev = existingVerifiedMap.get(sk.name.toLowerCase());
      if (verifiedPrev) {
        const bestScore = Math.max(sk.proficiencyScore, verifiedPrev.proficiencyScore);
        return {
          ...sk,
          proficiencyScore: bestScore,
          level: scoreToLevel(bestScore),
          verified: true,
        };
      }
      return sk;
    });

    const resumePayload = {
      userId: req.user._id,
      fileName: originalName,
      pageCount,
      uploadedAt: now,
      candidateName: analyzed.candidateName || req.user.name,
      email: analyzed.email || req.user.email,
      phone: analyzed.phone || '',
      headline: analyzed.headline || req.user.headline || '',
      summary: analyzed.summary || '',
      skills: mergedSkills,
      baselineSkills: mergedSkills.map((s) => ({ ...s })),
      education: analyzed.education || [],
      certifications: analyzed.certifications || [],
      experience: analyzed.experience || [],
      projects: analyzed.projects || [],
      aiInsights: analyzed.aiInsights || '',
      aiProvider: analyzed.aiProvider,
      rawResumeText: text,
      updatedAt: now,
    };

    await getCollection('resumes').updateOne(
      { userId: req.user._id },
      { $set: resumePayload },
      { upsert: true }
    );

    const state = await getSynchronizedStudentState(req.user, aiOverride);
    return res.json({
      message: `Analyzed "${originalName}" (${pageCount} page${pageCount > 1 ? 's' : ''}) and extracted ${mergedSkills.length} skills.`,
      ...state,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return next(err);
  }
});

router.post('/analyze-text', requireAuth, async (req, res, next) => {
  try {
    const rawText = String(req.body?.text || '').trim();
    const labelName = String(req.body?.fileName || 'Pasted_Resume.txt').trim();
    if (rawText.length < 40) {
      return res.status(400).json({ error: 'Please paste at least 40 characters of resume text to analyze.' });
    }

    const aiOverride = extractAiOverride(req);
    const analyzed = await analyzeResumeWithAI({
      rawText,
      targetCareerId: req.user.targetCareerId,
      aiOverride,
    });

    const now = new Date().toISOString();
    const existingResume = await getCollection('resumes').findOne({ userId: req.user._id });
    const existingVerifiedMap = new Map(
      (existingResume?.skills || []).filter((s) => s.verified).map((s) => [s.name.toLowerCase(), s])
    );

    const mergedSkills = (analyzed.skills || []).map((sk) => {
      const verifiedPrev = existingVerifiedMap.get(sk.name.toLowerCase());
      if (verifiedPrev) {
        const bestScore = Math.max(sk.proficiencyScore, verifiedPrev.proficiencyScore);
        return { ...sk, proficiencyScore: bestScore, level: scoreToLevel(bestScore), verified: true };
      }
      return sk;
    });

    const resumePayload = {
      userId: req.user._id,
      fileName: labelName,
      pageCount: 1,
      uploadedAt: now,
      candidateName: analyzed.candidateName || req.user.name,
      email: analyzed.email || req.user.email,
      phone: analyzed.phone || '',
      headline: analyzed.headline || req.user.headline || '',
      summary: analyzed.summary || '',
      skills: mergedSkills,
      baselineSkills: mergedSkills.map((s) => ({ ...s })),
      education: analyzed.education || [],
      certifications: analyzed.certifications || [],
      experience: analyzed.experience || [],
      projects: analyzed.projects || [],
      aiInsights: analyzed.aiInsights || '',
      aiProvider: analyzed.aiProvider,
      rawResumeText: rawText,
      updatedAt: now,
    };

    await getCollection('resumes').updateOne(
      { userId: req.user._id },
      { $set: resumePayload },
      { upsert: true }
    );

    const state = await getSynchronizedStudentState(req.user, aiOverride);
    return res.json({
      message: `Analyzed pasted resume text and extracted ${mergedSkills.length} skills.`,
      ...state,
    });
  } catch (err) {
    return next(err);
  }
});

router.put('/', requireAuth, async (req, res, next) => {
  try {
    const body = req.body || {};
    const existing = await getCollection('resumes').findOne({ userId: req.user._id });
    const now = new Date().toISOString();

    const sanitizedSkills = [];
    const rawSkills = Array.isArray(body.skills) ? body.skills : existing?.skills || [];
    for (const item of rawSkills) {
      const rawName = typeof item === 'string' ? item : item?.name;
      if (!rawName || !String(rawName).trim()) continue;
      const norm = normalizeSkillEntry(String(rawName));
      const score =
        typeof item === 'object' && item.proficiencyScore !== undefined
          ? Math.max(10, Math.min(100, Number(item.proficiencyScore) || 60))
          : levelToDefaultScore(item?.level);
      const canonicalName = norm?.name || String(rawName).trim();
      if (!sanitizedSkills.some((s) => s.name.toLowerCase() === canonicalName.toLowerCase())) {
        sanitizedSkills.push({
          name: canonicalName,
          category: norm?.category || item?.category || 'Additional Skills',
          proficiencyScore: Math.round(score),
          level: scoreToLevel(score),
          source: item?.source || 'manual',
          verified: Boolean(item?.verified),
          lastAssessedAt: item?.lastAssessedAt || null,
        });
      }
    }

    const cleanArray = (arr, mapper) =>
      Array.isArray(arr) ? arr.filter(Boolean).map((entry) => ({ id: entry.id || crypto.randomUUID().slice(0, 8), ...mapper(entry) })) : [];

    const updates = {
      userId: req.user._id,
      candidateName: body.candidateName !== undefined ? String(body.candidateName).trim() : existing?.candidateName || req.user.name,
      email: body.email !== undefined ? String(body.email).trim() : existing?.email || req.user.email,
      phone: body.phone !== undefined ? String(body.phone).trim() : existing?.phone || '',
      headline: body.headline !== undefined ? String(body.headline).trim() : existing?.headline || '',
      summary: body.summary !== undefined ? String(body.summary).trim() : existing?.summary || '',
      skills: sanitizedSkills,
      baselineSkills:
        existing?.baselineSkills && existing.baselineSkills.length > 0
          ? existing.baselineSkills
          : sanitizedSkills.map((s) => ({ ...s })),
      education:
        body.education !== undefined
          ? cleanArray(body.education, (e) => ({
              degree: String(e.degree || '').trim(),
              institution: String(e.institution || '').trim(),
              period: String(e.period || '').trim(),
              gpa: String(e.gpa || '').trim(),
            })).filter((e) => e.degree || e.institution)
          : existing?.education || [],
      certifications:
        body.certifications !== undefined
          ? cleanArray(body.certifications, (c) => ({
              name: String(c.name || '').trim(),
              issuer: String(c.issuer || '').trim(),
              year: String(c.year || '').trim(),
            })).filter((c) => c.name)
          : existing?.certifications || [],
      experience:
        body.experience !== undefined
          ? cleanArray(body.experience, (x) => ({
              role: String(x.role || '').trim(),
              company: String(x.company || '').trim(),
              duration: String(x.duration || '').trim(),
              highlights: String(x.highlights || '').trim(),
              technologies: Array.isArray(x.technologies) ? x.technologies.map((t) => String(t).trim()).filter(Boolean) : [],
            })).filter((x) => x.role || x.company)
          : existing?.experience || [],
      projects:
        body.projects !== undefined
          ? cleanArray(body.projects, (p) => ({
              title: String(p.title || '').trim(),
              description: String(p.description || '').trim(),
              technologies: Array.isArray(p.technologies) ? p.technologies.map((t) => String(t).trim()).filter(Boolean) : [],
            })).filter((p) => p.title)
          : existing?.projects || [],
      updatedAt: now,
    };

    await getCollection('resumes').updateOne(
      { userId: req.user._id },
      { $set: updates },
      { upsert: true }
    );

    const state = await getSynchronizedStudentState(req.user, extractAiOverride(req));
    return res.json({
      message: 'Resume profile saved and synced across skill gap analysis & roadmap.',
      ...state,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/improve', requireAuth, async (req, res, next) => {
  try {
    const aiOverride = extractAiOverride(req);
    const state = await getSynchronizedStudentState(req.user, aiOverride);
    const result = await generateImprovedResume({
      resume: state.resume || {},
      user: req.user,
      careerId: state.career.id,
      gapAnalysis: state.readiness.gapAnalysis,
      projects: state.projects,
      aiOverride,
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.post('/export-pdf', requireAuth, async (req, res, next) => {
  try {
    const savedResume = await getCollection('resumes').findOne({ userId: req.user._id });
    const resumePayload = req.body?.resume || savedResume || {
      candidateName: req.user.name,
      email: req.user.email,
      headline: req.user.headline,
      skills: [],
    };
    const { buffer, fileName } = await generateResumePdfFromData(resumePayload);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.send(buffer);
  } catch (err) {
    return next(err);
  }
});

export default router;
