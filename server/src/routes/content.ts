import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { optionalAuth } from '../middleware/auth';
import { submitLimiter } from '../middleware/rateLimit';

const router = Router();

router.get('/public', async (_req, res, next) => {
  try {
    const settings = await prisma.siteSetting.findMany();
    const map: Record<string, unknown> = {};
    for (const s of settings) {
      try {
        map[s.key] = JSON.parse(s.valueJson);
      } catch {
        map[s.key] = s.valueJson;
      }
    }

    const [lessonCount, gameCount, certsIssued] = await Promise.all([
      prisma.lesson.count({ where: { isActive: true } }),
      prisma.gameConfig.count({ where: { isActive: true } }),
      prisma.certificate.count({ where: { revoked: false } }),
    ]);

    res.json({
      settings: map,
      platformCounts: { lessonCount, gameCount, certsIssued },
    });
  } catch (err) {
    next(err);
  }
});

const feedbackSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(160),
  category: z.enum(['GENERAL', 'BUG', 'FEATURE', 'CERTIFICATE', 'SUPPORT']).default('GENERAL'),
  subject: z.string().min(3).max(140),
  message: z.string().min(10).max(2000),
});

router.post('/feedback', submitLimiter, optionalAuth, async (req, res, next) => {
  try {
    const data = feedbackSchema.parse(req.body);
    const created = await prisma.feedback.create({
      data: {
        userId: req.user?.id || null,
        name: data.name.trim(),
        email: data.email.trim(),
        category: data.category,
        subject: data.subject.trim(),
        message: data.message.trim(),
      },
    });
    res.status(201).json({ feedback: created, message: 'Thank you! Your message has been received.' });
  } catch (err) {
    next(err);
  }
});

export default router;
