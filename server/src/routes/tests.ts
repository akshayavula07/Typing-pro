import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { optionalAuth, requireAuth } from '../middleware/auth';
import { submitLimiter } from '../middleware/rateLimit';
import {
  analyzeAntiCheat,
  computeTypingStats,
  generateRandomWordsPassage,
  todayDateStr,
} from '../utils/typingStats';
import {
  checkAndAwardAchievements,
  recalculateUserLevel,
  recordKeyStats,
  updateStreakAndXp,
} from '../utils/gamification';

const router = Router();

const startSessionSchema = z.object({
  durationSeconds: z.number().int().min(10).max(1800),
  category: z.string().optional().default('TIMED_TEST'),
  customText: z.string().min(10).max(10000).optional(),
});

router.post('/session', optionalAuth, async (req, res, next) => {
  try {
    const { durationSeconds, customText } = startSessionSchema.parse(req.body);
    const wordCount = Math.min(450, Math.max(45, Math.ceil((durationSeconds / 60) * 140)));
    const targetText = customText ? customText.trim() : generateRandomWordsPassage(wordCount);

    const session = await prisma.testSession.create({
      data: {
        userId: req.user?.id || null,
        mode: 'TEST',
        durationSeconds,
        targetText,
        expiresAt: new Date(Date.now() + (durationSeconds + 180) * 1000),
      },
    });

    res.status(201).json({
      sessionId: session.id,
      durationSeconds: session.durationSeconds,
      targetText: session.targetText,
      startedAt: session.startedAt,
    });
  } catch (err) {
    next(err);
  }
});

const submitSchema = z.object({
  sessionId: z.string().min(5),
  typedText: z.string().max(25000),
  durationSeconds: z.number().min(1).max(1800),
  totalErrors: z.number().min(0).max(10000).optional(),
  category: z.string().optional().default('TIMED_TEST'),
  timeline: z
    .array(
      z.object({
        second: z.number(),
        wpm: z.number(),
        raw: z.number(),
        errors: z.number(),
      }),
    )
    .optional(),
  keystrokeIntervals: z.array(z.number()).max(4000).optional(),
});

router.post('/submit', submitLimiter, optionalAuth, async (req, res, next) => {
  try {
    const body = submitSchema.parse(req.body);
    const session = await prisma.testSession.findUnique({ where: { id: body.sessionId } });

    if (!session) {
      res.status(404).json({ error: 'Test session not found.' });
      return;
    }
    if (session.used) {
      res.status(409).json({ error: 'This test session has already been submitted.' });
      return;
    }

    const actualElapsedMs = Date.now() - session.startedAt.getTime();
    const effectiveDuration = Math.min(body.durationSeconds, session.durationSeconds);

    const stats = computeTypingStats({
      targetText: session.targetText,
      typedText: body.typedText,
      durationSeconds: Math.max(1, effectiveDuration),
      totalErrors: body.totalErrors,
      timeline: body.timeline,
    });

    const finishedFullText = body.typedText.length >= session.targetText.length;
    const flags = analyzeAntiCheat({
      expectedDurationSeconds: finishedFullText ? Math.max(1, effectiveDuration) : session.durationSeconds,
      actualElapsedMs,
      stats,
      keystrokeIntervals: body.keystrokeIntervals,
    });

    const isFlagged = flags.some((f) => f.severity === 'HIGH');

    await prisma.testSession.update({
      where: { id: session.id },
      data: { used: true, completedAt: new Date() },
    });

    const result = await prisma.typingResult.create({
      data: {
        userId: req.user?.id || null,
        sessionId: session.id,
        mode: 'TEST',
        category: body.category || 'TIMED_TEST',
        durationSeconds: Math.round(effectiveDuration),
        grossWpm: stats.grossWpm,
        netWpm: stats.netWpm,
        cpm: stats.cpm,
        accuracy: stats.accuracy,
        consistency: stats.consistency,
        correctChars: stats.correctChars,
        incorrectChars: stats.incorrectChars,
        totalChars: stats.totalChars,
        totalErrors: stats.totalErrors,
        timelineJson: JSON.stringify(body.timeline || []),
        mistypedCharsJson: JSON.stringify(stats.mistypedChars),
        isFlagged,
        flagReasonsJson: JSON.stringify(flags),
      },
    });

    if (flags.length > 0) {
      await prisma.suspiciousActivity.createMany({
        data: flags.map((f) => ({
          userId: req.user?.id || null,
          sessionId: session.id,
          eventType: f.eventType,
          severity: f.severity,
          details: f.details,
        })),
      });
    }

    let personalBest: number | null = null;
    let isNewBest = false;
    let newAchievements: string[] = [];
    let xpEarned = 0;

    if (req.user && !isFlagged) {
      const prevBest = await prisma.typingResult.aggregate({
        where: { userId: req.user.id, mode: 'TEST', isFlagged: false, id: { not: result.id } },
        _max: { netWpm: true },
      });
      const prevMax = prevBest._max.netWpm ?? 0;
      isNewBest = stats.netWpm > prevMax;
      personalBest = Math.max(prevMax, stats.netWpm);

      xpEarned = Math.max(15, Math.round(effectiveDuration / 3 + stats.netWpm * 0.4));
      await Promise.all([
        recordKeyStats(req.user.id, stats.hitChars, stats.mistypedChars),
        updateStreakAndXp(req.user.id, xpEarned),
      ]);
      await recalculateUserLevel(req.user.id);
      newAchievements = await checkAndAwardAchievements(req.user.id);

      // Update today's daily challenge if category matches
      if (body.category === 'DAILY_CHALLENGE') {
        const challenge = await prisma.dailyChallenge.findUnique({ where: { dateStr: todayDateStr() } });
        if (challenge) {
          const passed = stats.netWpm >= challenge.targetWpm && stats.accuracy >= challenge.targetAccuracy;
          const prevAttempt = await prisma.dailyChallengeAttempt.findUnique({
            where: { userId_challengeId: { userId: req.user.id, challengeId: challenge.id } },
          });
          await prisma.dailyChallengeAttempt.upsert({
            where: { userId_challengeId: { userId: req.user.id, challengeId: challenge.id } },
            create: {
              userId: req.user.id,
              challengeId: challenge.id,
              completed: passed,
              bestWpm: stats.netWpm,
              bestAccuracy: stats.accuracy,
              completedAt: passed ? new Date() : null,
            },
            update: {
              completed: (prevAttempt?.completed ?? false) || passed,
              bestWpm: Math.max(prevAttempt?.bestWpm ?? 0, stats.netWpm),
              bestAccuracy: Math.max(prevAttempt?.bestAccuracy ?? 0, stats.accuracy),
              completedAt: passed && !prevAttempt?.completed ? new Date() : prevAttempt?.completedAt,
            },
          });
          if (passed && !prevAttempt?.completed) {
            await updateStreakAndXp(req.user.id, challenge.xpReward);
            xpEarned += challenge.xpReward;
          }
        }
      }
    }

    res.status(201).json({
      resultId: result.id,
      stats,
      timeline: body.timeline || [],
      isFlagged,
      flags,
      personalBest,
      isNewBest,
      xpEarned,
      newAchievements,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/history', requireAuth, async (req, res, next) => {
  try {
    const limit = Math.min(100, Number(req.query.limit || 40));
    const results = await prisma.typingResult.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    const pb = await prisma.typingResult.aggregate({
      where: { userId: req.user!.id, isFlagged: false },
      _max: { netWpm: true, accuracy: true },
    });

    res.json({
      results: results.map((r) => ({
        ...r,
        timeline: JSON.parse(r.timelineJson || '[]'),
        mistypedChars: JSON.parse(r.mistypedCharsJson || '{}'),
      })),
      personalBestWpm: pb._max.netWpm ?? 0,
      personalBestAccuracy: pb._max.accuracy ?? 0,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/personal-best', requireAuth, async (req, res, next) => {
  try {
    const duration = req.query.duration ? Number(req.query.duration) : undefined;
    const agg = await prisma.typingResult.aggregate({
      where: {
        userId: req.user!.id,
        isFlagged: false,
        ...(duration && Number.isFinite(duration) ? { durationSeconds: duration } : {}),
      },
      _max: { netWpm: true, accuracy: true },
      _avg: { netWpm: true, accuracy: true },
      _count: { id: true },
    });
    res.json({
      bestWpm: agg._max.netWpm ?? 0,
      bestAccuracy: agg._max.accuracy ?? 0,
      avgWpm: Math.round((agg._avg.netWpm ?? 0) * 10) / 10,
      avgAccuracy: Math.round((agg._avg.accuracy ?? 0) * 10) / 10,
      totalTests: agg._count.id,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
