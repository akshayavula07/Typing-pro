import { Router } from 'express';
import { prisma } from '../db';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.id;

    const [
      user,
      allResults,
      recentResults,
      totalLessons,
      completedLessons,
      achievementsOwned,
      totalAchievements,
      keyErrors,
      lessons,
      gameCount,
      certificatesCount,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          fullName: true,
          username: true,
          xp: true,
          currentLevel: true,
          currentStreak: true,
          longestStreak: true,
          emailVerified: true,
        },
      }),
      prisma.typingResult.findMany({
        where: { userId, isFlagged: false },
        orderBy: { createdAt: 'asc' },
        select: {
          netWpm: true,
          grossWpm: true,
          accuracy: true,
          durationSeconds: true,
          createdAt: true,
          category: true,
        },
      }),
      prisma.typingResult.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.lesson.count({ where: { isActive: true } }),
      prisma.lessonProgress.count({ where: { userId, completed: true } }),
      prisma.userAchievement.findMany({
        where: { userId },
        include: { achievement: true },
        orderBy: { unlockedAt: 'desc' },
      }),
      prisma.achievement.count(),
      prisma.keyErrorStat.findMany({
        where: { userId },
        orderBy: { errorCount: 'desc' },
        take: 10,
      }),
      prisma.lesson.findMany({
        where: { isActive: true },
        orderBy: { orderIndex: 'asc' },
        include: {
          progress: { where: { userId } },
        },
      }),
      prisma.gameScore.count({ where: { userId } }),
      prisma.certificate.count({ where: { userId, revoked: false } }),
    ]);

    const testCount = allResults.length;
    const totalPracticeSeconds = allResults.reduce((s, r) => s + r.durationSeconds, 0);
    const highestWpm = testCount > 0 ? Math.max(...allResults.map((r) => r.netWpm)) : 0;
    const avgAccuracy =
      testCount > 0 ? Math.round((allResults.reduce((s, r) => s + r.accuracy, 0) / testCount) * 10) / 10 : 0;
    const recent5 = allResults.slice(-5);
    const currentWpm =
      recent5.length > 0 ? Math.round((recent5.reduce((s, r) => s + r.netWpm, 0) / recent5.length) * 10) / 10 : 0;

    // Build real weekly (last 7 days) & monthly (last 30 days) series strictly from DB records
    const buildSeries = (days: number) => {
      const map = new Map<string, { wpms: number[]; accs: number[]; minutes: number }>();
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
        map.set(d, { wpms: [], accs: [], minutes: 0 });
      }
      for (const r of allResults) {
        const d = r.createdAt.toISOString().slice(0, 10);
        const bucket = map.get(d);
        if (bucket) {
          bucket.wpms.push(r.netWpm);
          bucket.accs.push(r.accuracy);
          bucket.minutes += r.durationSeconds / 60;
        }
      }
      return Array.from(map.entries()).map(([date, b]) => ({
        date: date.slice(5),
        wpm: b.wpms.length ? Math.round((b.wpms.reduce((a, c) => a + c, 0) / b.wpms.length) * 10) / 10 : 0,
        accuracy: b.accs.length ? Math.round((b.accs.reduce((a, c) => a + c, 0) / b.accs.length) * 10) / 10 : 0,
        minutes: Math.round(b.minutes * 10) / 10,
        sessions: b.wpms.length,
      }));
    };

    const nextLesson = lessons.find((l) => !l.progress[0]?.completed) || lessons[0] || null;
    const overallProgress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    // Real AI-Powered Personalized Learning Analysis
    const weakKeys = keyErrors
      .filter((k) => k.errorCount > 0)
      .map((k) => ({
        key: k.charKey,
        errorCount: k.errorCount,
        hitCount: k.hitCount,
        errorRate:
          k.hitCount + k.errorCount > 0
            ? Math.round((k.errorCount / (k.hitCount + k.errorCount)) * 1000) / 10
            : 0,
      }))
      .sort((a, b) => b.errorRate - a.errorRate || b.errorCount - a.errorCount)
      .slice(0, 6);

    const recommendedDifficulty =
      currentWpm >= 75 && avgAccuracy >= 95
        ? 'PROFESSIONAL'
        : currentWpm >= 50 && avgAccuracy >= 93
          ? 'ADVANCED'
          : currentWpm >= 30 && avgAccuracy >= 90
            ? 'INTERMEDIATE'
            : 'BEGINNER';

    const suggestions: string[] = [];
    if (testCount === 0) {
      suggestions.push('Complete your first timed typing test or Lesson 1 to calibrate your personalized AI coaching plan.');
    } else {
      if (avgAccuracy < 92) {
        suggestions.push(
          `Your average accuracy is ${avgAccuracy}%. Slow down by 10–15% for two days and aim for 95%+ before pushing speed.`,
        );
      } else if (avgAccuracy >= 96) {
        suggestions.push(
          `Strong precision (${avgAccuracy}% accuracy)! Try pushing tempo in Speed Challenge or the next roadmap level.`,
        );
      }
      if (weakKeys.length > 0) {
        suggestions.push(
          `Focus on your most mistyped keys: ${weakKeys.slice(0, 3).map((k) => `"${k.key.toUpperCase()}" (${k.errorRate}% error)`).join(', ')}.`,
        );
      }
      if ((user?.currentStreak ?? 0) < 3) {
        suggestions.push('Short 10-minute daily sessions outperform marathon weekends for encoding muscle memory.');
      }
      if (currentWpm >= 25 && certificatesCount === 0) {
        suggestions.push('Your speed already qualifies you to attempt the Bronze Typing Pro certification exam!');
      }
    }

    const dailyPlan = [
      {
        step: 1,
        title: weakKeys.length > 0 ? 'Weak-Key Warm-Up' : 'Home Row Warm-Up',
        duration: '5 min',
        description:
          weakKeys.length > 0
            ? `Drill words rich in ${weakKeys.slice(0, 3).map((k) => k.key.toUpperCase()).join(', ')} at relaxed tempo.`
            : 'Open Alphabet Practice and complete one home row or alphabet refresher.',
        link: weakKeys.length > 0 ? '/practice?tab=words&mode=weak' : '/practice?tab=alphabet',
      },
      {
        step: 2,
        title: nextLesson ? `Lesson: ${nextLesson.title}` : 'Skill Practice',
        duration: '10 min',
        description: `Target ${nextLesson?.targetWpm ?? 25} WPM at ${nextLesson?.targetAccuracy ?? 92}% accuracy (${recommendedDifficulty} level).`,
        link: nextLesson ? `/practice?lesson=${nextLesson.id}` : '/practice',
      },
      {
        step: 3,
        title: 'Timed Benchmark Test',
        duration: '2 min',
        description: 'Run a 1-minute or 2-minute timed assessment to measure daily progress.',
        link: '/tests',
      },
      {
        step: 4,
        title: 'Reflex Game Cooldown',
        duration: '5 min',
        description: 'Play Word Rain or Speed Challenge to reinforce quick visual word recognition.',
        link: '/games',
      },
    ];

    res.json({
      user,
      summary: {
        currentWpm,
        avgAccuracy,
        highestWpm,
        completedLessons,
        totalLessons,
        overallProgress,
        totalPracticeSeconds,
        totalTests: testCount,
        gamesPlayed: gameCount,
        certificatesCount,
      },
      achievements: {
        unlocked: achievementsOwned.map((ua) => ({ ...ua.achievement, unlockedAt: ua.unlockedAt })),
        totalCount: totalAchievements,
      },
      recentResults: recentResults.map((r) => ({
        id: r.id,
        mode: r.mode,
        category: r.category,
        netWpm: r.netWpm,
        grossWpm: r.grossWpm,
        accuracy: r.accuracy,
        durationSeconds: r.durationSeconds,
        isFlagged: r.isFlagged,
        createdAt: r.createdAt,
      })),
      weeklyGraph: buildSeries(7),
      monthlyGraph: buildSeries(30),
      nextLesson: nextLesson
        ? {
            id: nextLesson.id,
            title: nextLesson.title,
            category: nextLesson.category,
            difficulty: nextLesson.difficulty,
            targetWpm: nextLesson.targetWpm,
            targetAccuracy: nextLesson.targetAccuracy,
          }
        : null,
      aiCoach: {
        weakKeys,
        recommendedDifficulty,
        suggestions,
        dailyPlan,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
