import { prisma } from '../db';
import { todayDateStr } from './typingStats';

export async function updateStreakAndXp(userId: string, xpGain: number): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { currentStreak: true, longestStreak: true, lastPracticeDate: true, xp: true },
  });
  if (!user) return;

  const today = todayDateStr();
  let nextStreak = user.currentStreak;

  if (user.lastPracticeDate !== today) {
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    nextStreak = user.lastPracticeDate === yesterday ? user.currentStreak + 1 : 1;
  }

  const nextLongest = Math.max(user.longestStreak, nextStreak);
  await prisma.user.update({
    where: { id: userId },
    data: {
      xp: user.xp + Math.max(0, Math.round(xpGain)),
      currentStreak: nextStreak,
      longestStreak: nextLongest,
      lastPracticeDate: today,
    },
  });
}

export async function recordKeyStats(
  userId: string,
  hitChars: Record<string, number>,
  mistypedChars: Record<string, number>,
): Promise<void> {
  const keys = new Set([...Object.keys(hitChars), ...Object.keys(mistypedChars)]);
  const ops = Array.from(keys)
    .slice(0, 60)
    .map((charKey) => {
      const hits = hitChars[charKey] || 0;
      const errs = mistypedChars[charKey] || 0;
      return prisma.keyErrorStat.upsert({
        where: { userId_charKey: { userId, charKey } },
        create: { userId, charKey, hitCount: hits, errorCount: errs },
        update: { hitCount: { increment: hits }, errorCount: { increment: errs } },
      });
    });
  if (ops.length > 0) {
    await prisma.$transaction(ops);
  }
}

export async function recalculateUserLevel(userId: string): Promise<number> {
  const [levels, completedLessons, bestResult] = await Promise.all([
    prisma.roadmapLevel.findMany({ orderBy: { level: 'asc' } }),
    prisma.lessonProgress.count({ where: { userId, completed: true } }),
    prisma.typingResult.findFirst({
      where: { userId, isFlagged: false },
      orderBy: [{ netWpm: 'desc' }, { accuracy: 'desc' }],
      select: { netWpm: true, accuracy: true },
    }),
  ]);

  const aggAcc = await prisma.typingResult.aggregate({
    where: { userId, isFlagged: false },
    _max: { netWpm: true, accuracy: true },
  });

  const maxWpm = aggAcc._max.netWpm ?? bestResult?.netWpm ?? 0;
  const maxAcc = aggAcc._max.accuracy ?? bestResult?.accuracy ?? 0;

  let unlockedLevel = 1;
  for (const lvl of levels) {
    if (
      completedLessons >= lvl.requiredLessons &&
      maxWpm >= lvl.requiredWpm &&
      maxAcc >= lvl.requiredAccuracy
    ) {
      unlockedLevel = Math.max(unlockedLevel, lvl.level);
    }
  }

  await prisma.user.update({
    where: { id: userId },
    data: { currentLevel: unlockedLevel },
  });
  return unlockedLevel;
}

export async function checkAndAwardAchievements(userId: string): Promise<string[]> {
  const [achievements, owned, completedLessons, testStats, user, gamesPlayed, certsCount] = await Promise.all([
    prisma.achievement.findMany(),
    prisma.userAchievement.findMany({ where: { userId }, select: { achievementId: true } }),
    prisma.lessonProgress.count({ where: { userId, completed: true } }),
    prisma.typingResult.aggregate({
      where: { userId, isFlagged: false },
      _count: { id: true },
      _max: { netWpm: true, accuracy: true },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { currentStreak: true, longestStreak: true } }),
    prisma.gameScore.count({ where: { userId } }),
    prisma.certificate.count({ where: { userId, revoked: false } }),
  ]);

  const ownedSet = new Set(owned.map((o) => o.achievementId));
  const maxWpm = testStats._max.netWpm ?? 0;
  const maxAcc = testStats._max.accuracy ?? 0;
  const testsCount = testStats._count.id;
  const bestStreak = Math.max(user?.currentStreak ?? 0, user?.longestStreak ?? 0);

  const newlyUnlocked: string[] = [];
  let bonusXp = 0;

  for (const ach of achievements) {
    if (ownedSet.has(ach.id)) continue;
    let qualifies = false;

    switch (ach.category) {
      case 'LESSONS':
        qualifies = completedLessons >= ach.threshold;
        break;
      case 'SPEED':
        qualifies = testsCount > 0 && maxWpm >= ach.threshold;
        break;
      case 'ACCURACY':
        qualifies = testsCount > 0 && maxAcc >= ach.threshold;
        break;
      case 'STREAK':
        qualifies = bestStreak >= ach.threshold;
        break;
      case 'GAMES':
        qualifies = gamesPlayed >= ach.threshold;
        break;
      case 'CERTIFICATION':
        qualifies = certsCount >= ach.threshold;
        break;
      default:
        break;
    }

    if (qualifies) {
      await prisma.userAchievement.create({
        data: { userId, achievementId: ach.id },
      });
      newlyUnlocked.push(ach.title);
      bonusXp += ach.xpReward;
    }
  }

  if (bonusXp > 0) {
    await prisma.user.update({
      where: { id: userId },
      data: { xp: { increment: bonusXp } },
    });
  }

  return newlyUnlocked;
}
