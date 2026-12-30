import { Router } from 'express';
import { getCollection } from '../db/database.js';
import { CAREERS_CATALOG, getCareerById } from '../data/careersCatalog.js';
import { hashPassword, verifyPassword, signToken, sanitizeUser, requireAuth } from '../middleware/auth.js';
import { DEMO_USER_EMAIL, ensureDemoStudentSeeded } from '../services/seedService.js';
import { extractAiOverride, getActiveAiStatus } from '../services/studentStateService.js';

const router = Router();

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

router.post('/register', async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      targetCareerId = 'full-stack-developer',
      experienceLevel = 'beginner',
      university = '',
      graduationYear = '',
      weeklyStudyHours = 8,
    } = req.body || {};

    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const usersCol = getCollection('users');
    const existing = await usersCol.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in instead.' });
    }

    const career = getCareerById(targetCareerId);
    const validLevel = ['beginner', 'intermediate', 'advanced'].includes(experienceLevel)
      ? experienceLevel
      : 'beginner';

    const now = new Date().toISOString();
    const userDoc = await usersCol.insertOne({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash: hashPassword(String(password)),
      headline: `Aspiring ${career.title}`,
      university: String(university || '').trim(),
      graduationYear: String(graduationYear || '').trim(),
      location: '',
      bio: '',
      targetCareerId: career.id,
      experienceLevel: validLevel,
      weeklyStudyHours: Math.max(2, Math.min(40, Number(weeklyStudyHours) || 8)),
      isDemo: false,
      createdAt: now,
      updatedAt: now,
    });

    await getCollection('resumes').insertOne({
      userId: userDoc._id,
      fileName: null,
      uploadedAt: null,
      candidateName: userDoc.name,
      email: userDoc.email,
      phone: '',
      headline: userDoc.headline,
      summary: '',
      skills: [],
      baselineSkills: [],
      education: [],
      certifications: [],
      experience: [],
      projects: [],
      aiInsights: '',
      aiProvider: null,
      rawResumeText: '',
      updatedAt: now,
    });

    const token = signToken(userDoc);
    return res.status(201).json({
      token,
      user: sanitizeUser(userDoc),
      career,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Please provide both a valid email and password.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await getCollection('users').findOne({ email: normalizedEmail });
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: sanitizeUser(user),
      career: getCareerById(user.targetCareerId),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/demo', async (req, res, next) => {
  try {
    const reset = Boolean(req.body?.reset);
    const demoUser = await ensureDemoStudentSeeded({ forceReset: reset });
    const token = signToken(demoUser);
    return res.json({
      token,
      user: sanitizeUser(demoUser),
      career: getCareerById(demoUser.targetCareerId),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', requireAuth, async (req, res, next) => {
  try {
    if (req.tokenClaims?.jti) {
      await getCollection('revoked_tokens').insertOne({
        jti: req.tokenClaims.jti,
        userId: req.user._id,
        revokedAt: new Date().toISOString(),
      });
    }
    return res.json({ message: 'Logged out successfully.' });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAuth, async (req, res) => {
  const aiOverride = extractAiOverride(req);
  return res.json({
    user: sanitizeUser(req.user),
    career: getCareerById(req.user.targetCareerId),
    aiStatus: getActiveAiStatus(aiOverride),
    demoEmail: DEMO_USER_EMAIL,
  });
});

router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const {
      name,
      headline,
      university,
      graduationYear,
      location,
      bio,
      targetCareerId,
      experienceLevel,
      weeklyStudyHours,
    } = req.body || {};

    const updates = { updatedAt: new Date().toISOString() };

    if (name !== undefined) {
      if (String(name).trim().length < 2) {
        return res.status(400).json({ error: 'Name must be at least 2 characters.' });
      }
      updates.name = String(name).trim();
    }
    if (headline !== undefined) updates.headline = String(headline).trim();
    if (university !== undefined) updates.university = String(university).trim();
    if (graduationYear !== undefined) updates.graduationYear = String(graduationYear).trim();
    if (location !== undefined) updates.location = String(location).trim();
    if (bio !== undefined) updates.bio = String(bio).trim();
    if (targetCareerId !== undefined) {
      const validCareer = CAREERS_CATALOG.find((c) => c.id === targetCareerId);
      if (!validCareer) return res.status(400).json({ error: 'Selected career option is invalid.' });
      updates.targetCareerId = validCareer.id;
    }
    if (experienceLevel !== undefined) {
      if (!['beginner', 'intermediate', 'advanced'].includes(experienceLevel)) {
        return res.status(400).json({ error: 'Experience level must be beginner, intermediate, or advanced.' });
      }
      updates.experienceLevel = experienceLevel;
    }
    if (weeklyStudyHours !== undefined) {
      const hrs = Number(weeklyStudyHours);
      if (Number.isNaN(hrs) || hrs < 1 || hrs > 60) {
        return res.status(400).json({ error: 'Weekly study hours must be between 1 and 60.' });
      }
      updates.weeklyStudyHours = Math.round(hrs);
    }

    const result = await getCollection('users').updateOne({ _id: req.user._id }, { $set: updates });
    return res.json({
      message: 'Profile updated and synchronized.',
      user: sanitizeUser(result.document),
      career: getCareerById(result.document.targetCareerId),
    });
  } catch (err) {
    return next(err);
  }
});

router.put('/password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Please provide both current and new passwords.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }
    if (!verifyPassword(String(currentPassword), req.user.passwordHash)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    await getCollection('users').updateOne(
      { _id: req.user._id },
      { $set: { passwordHash: hashPassword(String(newPassword)), updatedAt: new Date().toISOString() } }
    );

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
