import { prisma } from '../db';
import { todayDateStr } from './typingStats';

/**
 * Ensures critical non-user catalog data (especially the new Word Survival game
 * and today's Daily Challenge) exists in PostgreSQL or SQLite without overwriting
 * any real user accounts or performance records.
 */
export async function ensureCatalogIntegrity(): Promise<void> {
  try {
    await prisma.gameConfig.upsert({
      where: { slug: 'word-survival' },
      update: {},
      create: {
        slug: 'word-survival',
        name: 'Word Survival',
        description: 'Survive escalating waves before the countdown drains. Hit 10-word streaks to restore lives!',
        icon: 'Shield',
        difficultiesJson: JSON.stringify(['easy', 'medium', 'hard']),
        orderIndex: 8,
      },
    });

    const today = todayDateStr();
    await prisma.dailyChallenge.upsert({
      where: { dateStr: today },
      update: {},
      create: {
        dateStr: today,
        title: 'Precision Sprint Challenge',
        description: 'Type this passage cleanly at 40+ WPM with 94%+ accuracy to earn bonus XP.',
        category: 'SPEED',
        targetWpm: 40,
        targetAccuracy: 94,
        content: 'Focus beats haste every single time. When your eyes glide ahead to the upcoming word and your shoulders stay relaxed, clean keystrokes flow naturally across the keyboard.',
        xpReward: 120,
      },
    });
  } catch (err) {
    console.warn('[Bootstrap] Catalog check skipped (run prisma db push & db:seed if database is empty):', (err as Error).message);
  }
}
