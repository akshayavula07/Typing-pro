import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { optionalAuth, requireAuth } from '../middleware/auth';
import { todayDateStr } from '../utils/typingStats';

const router = Router();

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const period = String(req.query.period || 'all').toLowerCase(); // all | daily | weekly | monthly
    const sortBy = String(req.query.sortBy || 'speed').toLowerCase(); // speed | accuracy
    const scope = String(req.query.scope || 'global').toLowerCase(); // global | friends

    let since: Date | undefined;
    const now = Date.now();
    if (period === 'daily') since = new Date(now - 24 * 60 * 60 * 1000);
    else if (period === 'weekly') since = new Date(now - 7 * 24 * 60 * 60 * 1000);
    else if (period === 'monthly') since = new Date(now - 30 * 24 * 60 * 60 * 1000);

    let allowedUserIds: string[] | undefined;
    if (scope === 'friends') {
      if (!req.user) {
        res.status(401).json({ error: 'Log in to view your friends leaderboard.' });
        return;
      }
      const friendships = await prisma.friendship.findMany({
        where: { userId: req.user.id },
        select: { friendId: true },
      });
      allowedUserIds = [req.user.id, ...friendships.map((f) => f.friendId)];
    }

    const results = await prisma.typingResult.findMany({
      where: {
        isFlagged: false,
        userId: allowedUserIds ? { in: allowedUserIds } : { not: null },
        ...(since ? { createdAt: { gte: since } } : {}),
      },
      include: {
        user: {
          select: { id: true, username: true, fullName: true, currentLevel: true, xp: true, avatarUrl: true },
        },
      },
      orderBy: sortBy === 'accuracy' ? [{ accuracy: 'desc' }, { netWpm: 'desc' }] : [{ netWpm: 'desc' }, { accuracy: 'desc' }],
      take: 400,
    });

    // Deduplicate to each user's best qualifying result
    const bestByUser = new Map<string, (typeof results)[number]>();
    for (const r of results) {
      if (!r.userId || !r.user) continue;
      if (!bestByUser.has(r.userId)) {
        bestByUser.set(r.userId, r);
      }
    }

    const entries = Array.from(bestByUser.values())
      .slice(0, 50)
      .map((r, idx) => ({
        rank: idx + 1,
        userId: r.user!.id,
        username: r.user!.username,
        fullName: r.user!.fullName,
        level: r.user!.currentLevel,
        xp: r.user!.xp,
        netWpm: r.netWpm,
        grossWpm: r.grossWpm,
        accuracy: r.accuracy,
        durationSeconds: r.durationSeconds,
        createdAt: r.createdAt,
      }));

    res.json({ entries, period, sortBy, scope });
  } catch (err) {
    next(err);
  }
});

router.get('/achievements', optionalAuth, async (req, res, next) => {
  try {
    const achievements = await prisma.achievement.findMany({ orderBy: [{ category: 'asc' }, { threshold: 'asc' }] });
    let unlockedMap = new Map<string, Date>();
    if (req.user) {
      const owned = await prisma.userAchievement.findMany({ where: { userId: req.user.id } });
      unlockedMap = new Map(owned.map((o) => [o.achievementId, o.unlockedAt]));
    }
    res.json({
      achievements: achievements.map((a) => ({
        ...a,
        unlocked: unlockedMap.has(a.id),
        unlockedAt: unlockedMap.get(a.id) || null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/daily-challenge', optionalAuth, async (req, res, next) => {
  try {
    const today = todayDateStr();
    let challenge = await prisma.dailyChallenge.findUnique({ where: { dateStr: today } });
    if (!challenge) {
      challenge = await prisma.dailyChallenge.create({
        data: {
          dateStr: today,
          title: 'Daily Flow Sprint',
          description: 'Type cleanly at 35+ WPM with 93%+ accuracy to earn today’s XP bonus.',
          category: 'SPEED',
          targetWpm: 35,
          targetAccuracy: 93,
          content: 'Great typists build speed silently through consistent focus, clean posture, and unhurried precision on every single keystroke.',
          xpReward: 120,
        },
      });
    }

    let attempt = null;
    if (req.user) {
      attempt = await prisma.dailyChallengeAttempt.findUnique({
        where: { userId_challengeId: { userId: req.user.id, challengeId: challenge.id } },
      });
    }

    res.json({ challenge, attempt });
  } catch (err) {
    next(err);
  }
});

router.get('/friends', requireAuth, async (req, res, next) => {
  try {
    const rows = await prisma.friendship.findMany({
      where: { userId: req.user!.id },
      include: { friend: { select: { id: true, username: true, fullName: true, currentLevel: true, xp: true } } },
    });
    res.json({ friends: rows.map((r) => r.friend) });
  } catch (err) {
    next(err);
  }
});

router.post('/friends', requireAuth, async (req, res, next) => {
  try {
    const { username } = z.object({ username: z.string().min(2).max(50) }).parse(req.body);
    const target = await prisma.user.findUnique({
      where: { username: username.trim() },
      select: { id: true, username: true, fullName: true },
    });
    if (!target) {
      res.status(404).json({ error: `No user found with username "${username}".` });
      return;
    }
    if (target.id === req.user!.id) {
      res.status(400).json({ error: 'You cannot add yourself as a friend.' });
      return;
    }

    await prisma.friendship.upsert({
      where: { userId_friendId: { userId: req.user!.id, friendId: target.id } },
      update: {},
      create: { userId: req.user!.id, friendId: target.id },
    });

    res.status(201).json({ friend: target, message: `Added ${target.username} to your friends leaderboard!` });
  } catch (err) {
    next(err);
  }
});

router.delete('/friends/:friendId', requireAuth, async (req, res, next) => {
  try {
    await prisma.friendship.deleteMany({
      where: { userId: req.user!.id, friendId: String(req.params.friendId) },
    });
    res.json({ message: 'Friend removed.' });
  } catch (err) {
    next(err);
  }
});

export default router;
