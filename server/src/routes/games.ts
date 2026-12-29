import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { requireAuth } from '../middleware/auth';
import { submitLimiter } from '../middleware/rateLimit';
import { checkAndAwardAchievements, updateStreakAndXp } from '../utils/gamification';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const games = await prisma.gameConfig.findMany({
      where: { isActive: true },
      orderBy: { orderIndex: 'asc' },
    });
    res.json({
      games: games.map((g) => ({
        ...g,
        difficulties: JSON.parse(g.difficultiesJson || '["easy","medium","hard"]'),
      })),
    });
  } catch (err) {
    next(err);
  }
});

const scoreSchema = z.object({
  gameSlug: z.string().min(2).max(50),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  score: z.number().int().min(0).max(500000),
  levelReached: z.number().int().min(1).max(100).default(1),
  wpm: z.number().min(0).max(250).default(0),
  accuracy: z.number().min(0).max(100).default(0),
  durationSeconds: z.number().int().min(0).max(3600).default(0),
});

router.post('/score', submitLimiter, requireAuth, async (req, res, next) => {
  try {
    const body = scoreSchema.parse(req.body);
    const saved = await prisma.gameScore.create({
      data: {
        userId: req.user!.id,
        gameSlug: body.gameSlug,
        difficulty: body.difficulty,
        score: body.score,
        levelReached: body.levelReached,
        wpm: Math.round(body.wpm * 10) / 10,
        accuracy: Math.round(body.accuracy * 10) / 10,
        durationSeconds: body.durationSeconds,
      },
    });

    const xpEarned = Math.min(80, Math.max(15, Math.round(body.score / 25)));
    await updateStreakAndXp(req.user!.id, xpEarned);
    const newAchievements = await checkAndAwardAchievements(req.user!.id);

    res.status(201).json({ score: saved, xpEarned, newAchievements });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug/leaderboard', async (req, res, next) => {
  try {
    const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty : undefined;
    const rows = await prisma.gameScore.findMany({
      where: {
        gameSlug: req.params.slug,
        ...(difficulty && difficulty !== 'all' ? { difficulty } : {}),
      },
      orderBy: [{ score: 'desc' }, { wpm: 'desc' }],
      take: 25,
      include: {
        user: { select: { id: true, username: true, fullName: true, avatarUrl: true } },
      },
    });

    res.json({
      leaderboard: rows.map((r, i) => ({
        rank: i + 1,
        id: r.id,
        username: r.user.username,
        fullName: r.user.fullName,
        difficulty: r.difficulty,
        score: r.score,
        levelReached: r.levelReached,
        wpm: r.wpm,
        accuracy: r.accuracy,
        createdAt: r.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
