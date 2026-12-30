import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getCollection } from '../db/database.js';
import { runCodeWithCompiler } from '../services/compilerService.js';
import {
  PRACTICE_CHALLENGES,
  buildPracticeCatalogWithProgress,
} from '../data/practiceChallenges.js';

const router = Router();

router.get('/challenges', requireAuth, async (req, res, next) => {
  try {
    const docs = await getCollection('practice_progress').find({ userId: req.user._id });
    const challenges = buildPracticeCatalogWithProgress({ progressDocs: docs });
    return res.json({ challenges });
  } catch (err) {
    return next(err);
  }
});

router.post('/challenges/next-unseen', requireAuth, async (req, res, next) => {
  try {
    const { language = 'all', currentChallengeId = '' } = req.body || {};
    const docs = await getCollection('practice_progress').find({ userId: req.user._id });
    const solvedIds = new Set(docs.filter((d) => d.solved).map((d) => d.challengeId));
    const seenIds = new Set(docs.map((d) => d.challengeId));

    const langFilter = String(language || 'all').toLowerCase();
    const candidates = PRACTICE_CHALLENGES.filter(
      (c) => langFilter === 'all' || c.language === langFilter
    );

    const unseen = candidates.filter(
      (c) => !seenIds.has(c.id) && c.id !== currentChallengeId
    );
    const unsolved = candidates.filter(
      (c) => !solvedIds.has(c.id) && c.id !== currentChallengeId
    );

    const pool = unseen.length > 0 ? unseen : unsolved.length > 0 ? unsolved : candidates.filter((c) => c.id !== currentChallengeId);
    const picked = pool[0] || candidates[0] || PRACTICE_CHALLENGES[0];

    if (picked) {
      await getCollection('practice_progress').updateOne(
        { userId: req.user._id, challengeId: picked.id },
        {
          $set: {
            userId: req.user._id,
            challengeId: picked.id,
            seenAt: new Date().toISOString(),
          },
        },
        { upsert: true }
      );
    }

    const updatedDocs = await getCollection('practice_progress').find({ userId: req.user._id });
    return res.json({
      challenge: picked,
      unseenRemaining: Math.max(0, unseen.length - 1),
      challenges: buildPracticeCatalogWithProgress({ progressDocs: updatedDocs }),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/challenges/:challengeId/solve', requireAuth, async (req, res, next) => {
  try {
    const ch = PRACTICE_CHALLENGES.find((c) => c.id === req.params.challengeId);
    if (!ch) {
      return res.status(404).json({ error: 'Practice challenge not found.' });
    }
    const { output = '', code = '' } = req.body || {};
    const expected = (ch.expectedOutputIncludes || '').trim();
    const passed = expected ? String(output).includes(expected) : true;
    const now = new Date().toISOString();

    await getCollection('practice_progress').updateOne(
      { userId: req.user._id, challengeId: ch.id },
      {
        $set: {
          userId: req.user._id,
          challengeId: ch.id,
          solved: passed,
          lastCode: String(code).slice(0, 12000),
          seenAt: now,
          solvedAt: passed ? now : null,
        },
      },
      { upsert: true }
    );

    const docs = await getCollection('practice_progress').find({ userId: req.user._id });
    return res.json({
      passed,
      message: passed
        ? `Passed challenge "${ch.title}"! Marked complete so your next challenge stays fresh.`
        : `Output did not yet include expected result ("${expected}"). Try refining your code and run again.`,
      challenges: buildPracticeCatalogWithProgress({ progressDocs: docs }),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/run', requireAuth, async (req, res, next) => {
  try {
    const { language, code, stdin = '' } = req.body || {};
    if (!language) {
      return res.status(400).json({ error: 'Compiler language is required.' });
    }
    const result = await runCodeWithCompiler({ language, code, stdin });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

export default router;
