import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { optionalAuth, requireAuth } from '../middleware/auth';
import { computeTypingStats } from '../utils/typingStats';
import {
  checkAndAwardAchievements,
  recalculateUserLevel,
  recordKeyStats,
  updateStreakAndXp,
} from '../utils/gamification';

const router = Router();

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category.toUpperCase() : undefined;
    const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty.toUpperCase() : undefined;
    const levelNumber = req.query.level ? Number(req.query.level) : undefined;

    const lessons = await prisma.lesson.findMany({
      where: {
        isActive: true,
        ...(category ? { category } : {}),
        ...(difficulty ? { difficulty } : {}),
        ...(levelNumber && Number.isFinite(levelNumber) ? { levelNumber } : {}),
      },
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
    });

    let progressMap = new Map<string, { completed: boolean; bestWpm: number; bestAccuracy: number; attempts: number }>();
    if (req.user) {
      const progress = await prisma.lessonProgress.findMany({
        where: { userId: req.user.id },
      });
      progressMap = new Map(
        progress.map((p) => [
          p.lessonId,
          { completed: p.completed, bestWpm: p.bestWpm, bestAccuracy: p.bestAccuracy, attempts: p.attempts },
        ]),
      );
    }

    res.json({
      lessons: lessons.map((l) => ({
        ...l,
        progress: progressMap.get(l.id) || null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/roadmap', optionalAuth, async (req, res, next) => {
  try {
    const [levels, lessons] = await Promise.all([
      prisma.roadmapLevel.findMany({ orderBy: { level: 'asc' } }),
      prisma.lesson.findMany({ where: { isActive: true }, orderBy: { orderIndex: 'asc' } }),
    ]);

    let completedLessons = 0;
    let maxWpm = 0;
    let maxAccuracy = 0;
    const completedSet = new Set<string>();

    if (req.user) {
      const [progress, agg] = await Promise.all([
        prisma.lessonProgress.findMany({ where: { userId: req.user.id, completed: true } }),
        prisma.typingResult.aggregate({
          where: { userId: req.user.id, isFlagged: false },
          _max: { netWpm: true, accuracy: true },
        }),
      ]);
      completedLessons = progress.length;
      progress.forEach((p) => completedSet.add(p.lessonId));
      maxWpm = agg._max.netWpm ?? 0;
      maxAccuracy = agg._max.accuracy ?? 0;
    }

    const data = levels.map((lvl) => {
      const lvlLessons = lessons
        .filter((l) => l.levelNumber === lvl.level)
        .map((l) => ({
          id: l.id,
          slug: l.slug,
          title: l.title,
          category: l.category,
          targetWpm: l.targetWpm,
          targetAccuracy: l.targetAccuracy,
          completed: completedSet.has(l.id),
        }));
      const unlocked =
        lvl.level === 1 ||
        (Boolean(req.user) &&
          completedLessons >= lvl.requiredLessons &&
          maxWpm >= lvl.requiredWpm &&
          maxAccuracy >= lvl.requiredAccuracy);
      const completedCount = lvlLessons.filter((l) => l.completed).length;

      return {
        ...lvl,
        unlocked,
        lessons: lvlLessons,
        completedCount,
        totalLessons: lvlLessons.length,
      };
    });

    res.json({
      roadmap: data,
      userMetrics: req.user ? { completedLessons, maxWpm, maxAccuracy } : null,
    });
  } catch (err) {
    next(err);
  }
});

const completeSchema = z.object({
  typedText: z.string().min(1).max(20000),
  durationSeconds: z.number().min(1).max(3600),
  totalErrors: z.number().min(0).max(5000).optional(),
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
});

router.post('/:id/complete', requireAuth, async (req, res, next) => {
  try {
    const lesson = await prisma.lesson.findUnique({ where: { id: String(req.params.id) } });
    if (!lesson) {
      res.status(404).json({ error: 'Lesson not found.' });
      return;
    }

    const body = completeSchema.parse(req.body);
    const stats = computeTypingStats({
      targetText: lesson.content,
      typedText: body.typedText,
      durationSeconds: body.durationSeconds,
      totalErrors: body.totalErrors,
      timeline: body.timeline,
    });

    const meetsTarget = stats.netWpm >= Math.max(8, lesson.targetWpm * 0.7) && stats.accuracy >= Math.max(70, lesson.targetAccuracy - 10);
    const existing = await prisma.lessonProgress.findUnique({
      where: { userId_lessonId: { userId: req.user!.id, lessonId: lesson.id } },
    });

    const progress = await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: req.user!.id, lessonId: lesson.id } },
      create: {
        userId: req.user!.id,
        lessonId: lesson.id,
        completed: meetsTarget,
        bestWpm: stats.netWpm,
        bestAccuracy: stats.accuracy,
        attempts: 1,
        totalSeconds: Math.round(body.durationSeconds),
        lastCompletedAt: meetsTarget ? new Date() : null,
      },
      update: {
        completed: (existing?.completed ?? false) || meetsTarget,
        bestWpm: Math.max(existing?.bestWpm ?? 0, stats.netWpm),
        bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, stats.accuracy),
        attempts: { increment: 1 },
        totalSeconds: { increment: Math.round(body.durationSeconds) },
        lastCompletedAt: meetsTarget ? new Date() : existing?.lastCompletedAt,
      },
    });

    // Store typing result for dashboard analytics & history
    const typingResult = await prisma.typingResult.create({
      data: {
        userId: req.user!.id,
        lessonId: lesson.id,
        mode: 'PRACTICE',
        category: lesson.category,
        durationSeconds: Math.round(body.durationSeconds),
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
      },
    });

    const xpEarned = meetsTarget ? (existing?.completed ? 20 : 60) : 10;
    await Promise.all([
      recordKeyStats(req.user!.id, stats.hitChars, stats.mistypedChars),
      updateStreakAndXp(req.user!.id, xpEarned),
    ]);

    const unlockedLevel = await recalculateUserLevel(req.user!.id);
    const newAchievements = await checkAndAwardAchievements(req.user!.id);

    res.json({
      stats,
      progress,
      resultId: typingResult.id,
      passed: meetsTarget,
      xpEarned,
      unlockedLevel,
      newAchievements,
    });
  } catch (err) {
    next(err);
  }
});

// Weak-key practice generator
router.get('/weak-words', requireAuth, async (req, res, next) => {
  try {
    const stats = await prisma.keyErrorStat.findMany({
      where: { userId: req.user!.id, errorCount: { gt: 0 } },
      orderBy: { errorCount: 'desc' },
      take: 6,
    });

    const weakKeys = stats.filter((s) => s.charKey !== 'Space' && s.charKey.length === 1).map((s) => s.charKey);
    const wordPool = [
      'practice', 'keyboard', 'rhythm', 'question', 'zebra', 'oxygen', 'jigsaw', 'matrix',
      'puzzle', 'quartz', 'syntax', 'velocity', 'accuracy', 'wizard', 'galaxy', 'fixture',
      'breeze', 'knight', 'bridge', 'frozen', 'whisper', 'express', 'justice', 'dynamic',
      'quality', 'network', 'develop', 'project', 'success', 'balance', 'capture', 'compile',
      'execute', 'feature', 'gateway', 'harmony', 'imagine', 'journal', 'keyword', 'library',
      'monitor', 'numbers', 'operate', 'pattern', 'quantum', 'resolve', 'storage', 'upgrade',
      'version', 'warning', 'example', 'analyze', 'browser', 'chapter', 'decimal', 'element',
    ];

    const matched = weakKeys.length
      ? wordPool.filter((w) => weakKeys.some((k) => w.includes(k)))
      : wordPool.slice(0, 20);

    const practiceWords: string[] = [];
    const source = matched.length >= 6 ? matched : wordPool;
    for (let i = 0; i < 28; i++) {
      practiceWords.push(source[Math.floor(Math.random() * source.length)]);
    }

    res.json({
      weakKeys: stats.map((s) => ({
        key: s.charKey,
        errorCount: s.errorCount,
        hitCount: s.hitCount,
        errorRate: s.hitCount + s.errorCount > 0 ? Math.round((s.errorCount / (s.hitCount + s.errorCount)) * 1000) / 10 : 0,
      })),
      content: practiceWords.join(' '),
    });
  } catch (err) {
    next(err);
  }
});

// Custom Texts CRUD
router.get('/custom-texts', requireAuth, async (req, res, next) => {
  try {
    const items = await prisma.customText.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ customTexts: items });
  } catch (err) {
    next(err);
  }
});

router.post('/custom-texts', requireAuth, async (req, res, next) => {
  try {
    const data = z.object({ title: z.string().min(2).max(100), content: z.string().min(10).max(10000) }).parse(req.body);
    const created = await prisma.customText.create({
      data: { userId: req.user!.id, title: data.title.trim(), content: data.content.trim() },
    });
    res.status(201).json({ customText: created });
  } catch (err) {
    next(err);
  }
});

router.delete('/custom-texts/:id', requireAuth, async (req, res, next) => {
  try {
    const existing = await prisma.customText.findFirst({ where: { id: String(req.params.id), userId: req.user!.id } });
    if (!existing) {
      res.status(404).json({ error: 'Custom text not found.' });
      return;
    }
    await prisma.customText.delete({ where: { id: existing.id } });
    res.json({ message: 'Custom text deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
