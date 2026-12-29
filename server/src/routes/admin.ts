import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { requireAdmin, requireAuth } from '../middleware/auth';

const router = Router();
router.use(requireAuth, requireAdmin);

// Analytics Overview (100% real DB aggregates)
router.get('/analytics', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalTests,
      totalLessons,
      totalGames,
      totalCerts,
      revokedCerts,
      openFeedback,
      flaggedLogs,
      avgAgg,
      recentResults,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.typingResult.count(),
      prisma.lesson.count(),
      prisma.gameScore.count(),
      prisma.certificate.count(),
      prisma.certificate.count({ where: { revoked: true } }),
      prisma.feedback.count({ where: { status: 'OPEN' } }),
      prisma.suspiciousActivity.count({ where: { reviewed: false } }),
      prisma.typingResult.aggregate({
        where: { isFlagged: false },
        _avg: { netWpm: true, accuracy: true },
        _max: { netWpm: true },
      }),
      prisma.typingResult.findMany({
        orderBy: { createdAt: 'desc' },
        take: 15,
        include: { user: { select: { username: true, fullName: true } } },
      }),
    ]);

    res.json({
      stats: {
        totalUsers,
        totalTests,
        totalLessons,
        totalGames,
        totalCerts,
        revokedCerts,
        openFeedback,
        flaggedLogs,
        avgWpm: Math.round((avgAgg._avg.netWpm ?? 0) * 10) / 10,
        avgAccuracy: Math.round((avgAgg._avg.accuracy ?? 0) * 10) / 10,
        maxWpm: avgAgg._max.netWpm ?? 0,
      },
      recentResults,
    });
  } catch (err) {
    next(err);
  }
});

// Users Management
router.get('/users', async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        username: true,
        fullName: true,
        role: true,
        emailVerified: true,
        currentLevel: true,
        xp: true,
        currentStreak: true,
        suspended: true,
        createdAt: true,
        _count: {
          select: { typingResults: true, certificates: true, gameScores: true },
        },
      },
    });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id', async (req, res, next) => {
  try {
    const body = z
      .object({
        role: z.enum(['USER', 'ADMIN']).optional(),
        suspended: z.boolean().optional(),
        emailVerified: z.boolean().optional(),
      })
      .parse(req.body);

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: body,
      select: { id: true, email: true, username: true, role: true, suspended: true, emailVerified: true },
    });
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

// Lessons CRUD
const lessonSchema = z.object({
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  category: z.enum(['ALPHABET', 'WORD', 'SENTENCE', 'PARAGRAPH', 'CODE', 'EMAIL', 'PUNCTUATION']),
  subcategory: z.string().min(1).max(60),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'PROFESSIONAL']),
  levelNumber: z.number().int().min(1).max(10),
  title: z.string().min(3).max(120),
  description: z.string().min(5).max(400),
  content: z.string().min(10).max(10000),
  focusKeys: z.string().max(40).default(''),
  targetWpm: z.number().int().min(5).max(180),
  targetAccuracy: z.number().min(50).max(100),
  orderIndex: z.number().int().min(0).max(1000).default(50),
  isActive: z.boolean().default(true),
});

router.get('/lessons', async (_req, res, next) => {
  try {
    const lessons = await prisma.lesson.findMany({ orderBy: [{ levelNumber: 'asc' }, { orderIndex: 'asc' }] });
    res.json({ lessons });
  } catch (err) {
    next(err);
  }
});

router.post('/lessons', async (req, res, next) => {
  try {
    const data = lessonSchema.parse(req.body);
    const created = await prisma.lesson.create({ data });
    res.status(201).json({ lesson: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/lessons/:id', async (req, res, next) => {
  try {
    const data = lessonSchema.partial().parse(req.body);
    const updated = await prisma.lesson.update({ where: { id: req.params.id }, data });
    res.json({ lesson: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/lessons/:id', async (req, res, next) => {
  try {
    await prisma.lesson.delete({ where: { id: req.params.id } });
    res.json({ message: 'Lesson deleted.' });
  } catch (err) {
    next(err);
  }
});

// Games Management
router.get('/games', async (_req, res, next) => {
  try {
    const games = await prisma.gameConfig.findMany({ orderBy: { orderIndex: 'asc' } });
    res.json({
      games: games.map((g) => ({ ...g, difficulties: JSON.parse(g.difficultiesJson || '[]') })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/games/:id', async (req, res, next) => {
  try {
    const body = z
      .object({
        name: z.string().min(2).max(80).optional(),
        description: z.string().min(5).max(300).optional(),
        isActive: z.boolean().optional(),
        difficulties: z.array(z.string()).optional(),
      })
      .parse(req.body);

    const updated = await prisma.gameConfig.update({
      where: { id: req.params.id },
      data: {
        name: body.name,
        description: body.description,
        isActive: body.isActive,
        ...(body.difficulties ? { difficultiesJson: JSON.stringify(body.difficulties) } : {}),
      },
    });
    res.json({ game: { ...updated, difficulties: JSON.parse(updated.difficultiesJson) } });
  } catch (err) {
    next(err);
  }
});

// Certificates Management
router.get('/certificates', async (_req, res, next) => {
  try {
    const certificates = await prisma.certificate.findMany({
      orderBy: { issuedAt: 'desc' },
      include: { user: { select: { email: true, username: true } } },
    });
    res.json({ certificates });
  } catch (err) {
    next(err);
  }
});

router.patch('/certificates/:id', async (req, res, next) => {
  try {
    const body = z
      .object({
        revoked: z.boolean(),
        revokedReason: z.string().max(300).optional().nullable(),
      })
      .parse(req.body);

    const updated = await prisma.certificate.update({
      where: { id: req.params.id },
      data: {
        revoked: body.revoked,
        revokedReason: body.revoked ? body.revokedReason || 'Revoked by administrator' : null,
        revokedAt: body.revoked ? new Date() : null,
      },
    });
    res.json({ certificate: updated });
  } catch (err) {
    next(err);
  }
});

// Suspicious Activities
router.get('/suspicious', async (_req, res, next) => {
  try {
    const logs = await prisma.suspiciousActivity.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { user: { select: { username: true, email: true } } },
    });
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

router.patch('/suspicious/:id', async (req, res, next) => {
  try {
    const body = z.object({ reviewed: z.boolean(), resolution: z.string().max(300).optional() }).parse(req.body);
    const updated = await prisma.suspiciousActivity.update({ where: { id: req.params.id }, data: body });
    res.json({ log: updated });
  } catch (err) {
    next(err);
  }
});

// Feedback Management
router.get('/feedback', async (_req, res, next) => {
  try {
    const feedbacks = await prisma.feedback.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
    res.json({ feedbacks });
  } catch (err) {
    next(err);
  }
});

router.patch('/feedback/:id', async (req, res, next) => {
  try {
    const body = z
      .object({
        status: z.enum(['OPEN', 'REVIEWED', 'RESOLVED']),
        adminNote: z.string().max(500).optional().nullable(),
      })
      .parse(req.body);
    const updated = await prisma.feedback.update({ where: { id: req.params.id }, data: body });
    res.json({ feedback: updated });
  } catch (err) {
    next(err);
  }
});

// Site Content Settings
router.get('/settings', async (_req, res, next) => {
  try {
    const rows = await prisma.siteSetting.findMany();
    res.json({ settings: rows });
  } catch (err) {
    next(err);
  }
});

router.put('/settings/:key', async (req, res, next) => {
  try {
    const { value } = z.object({ value: z.unknown() }).parse(req.body);
    const saved = await prisma.siteSetting.upsert({
      where: { key: req.params.key },
      update: { valueJson: JSON.stringify(value) },
      create: { key: req.params.key, valueJson: JSON.stringify(value) },
    });
    res.json({ setting: saved });
  } catch (err) {
    next(err);
  }
});

export default router;
