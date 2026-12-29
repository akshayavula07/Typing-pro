import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { CERT_DISCLAIMER, CertTierConfig, DEFAULT_CERT_TIERS } from '../config';
import { requireAuth } from '../middleware/auth';
import { submitLimiter } from '../middleware/rateLimit';
import {
  analyzeAntiCheat,
  computeTypingStats,
  generateCertificateCode,
  generateCertificationPassage,
} from '../utils/typingStats';
import { generateCertificatePdfBuffer } from '../utils/certGenerator';
import { checkAndAwardAchievements, updateStreakAndXp } from '../utils/gamification';

const router = Router();

export async function getCertTiers(): Promise<CertTierConfig[]> {
  const setting = await prisma.siteSetting.findUnique({ where: { key: 'cert_tiers' } });
  if (!setting) return DEFAULT_CERT_TIERS;
  try {
    const parsed = JSON.parse(setting.valueJson);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CERT_TIERS;
  } catch {
    return DEFAULT_CERT_TIERS;
  }
}

router.get('/tiers', async (_req, res, next) => {
  try {
    const tiers = await getCertTiers();
    res.json({ tiers, disclaimer: CERT_DISCLAIMER });
  } catch (err) {
    next(err);
  }
});

router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const certs = await prisma.certificate.findMany({
      where: { userId: req.user!.id },
      orderBy: { issuedAt: 'desc' },
    });
    res.json({ certificates: certs, disclaimer: CERT_DISCLAIMER });
  } catch (err) {
    next(err);
  }
});

router.post('/start', requireAuth, async (req, res, next) => {
  try {
    const { tier } = z
      .object({ tier: z.enum(['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND']) })
      .parse(req.body);
    const tiers = await getCertTiers();
    const tierConfig = tiers.find((t) => t.tier === tier);
    if (!tierConfig) {
      res.status(404).json({ error: 'Certification tier not found.' });
      return;
    }

    const targetText = generateCertificationPassage(tierConfig.durationSeconds);
    const session = await prisma.testSession.create({
      data: {
        userId: req.user!.id,
        mode: 'CERTIFICATION',
        certificationTier: tierConfig.tier,
        durationSeconds: tierConfig.durationSeconds,
        targetText,
        expiresAt: new Date(Date.now() + (tierConfig.durationSeconds + 180) * 1000),
      },
    });

    res.status(201).json({
      sessionId: session.id,
      tier: tierConfig,
      targetText: session.targetText,
      durationSeconds: session.durationSeconds,
      disclaimer: CERT_DISCLAIMER,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/violation', requireAuth, async (req, res, next) => {
  try {
    const body = z
      .object({
        sessionId: z.string().min(5),
        eventType: z.enum(['TAB_SWITCH', 'WINDOW_BLUR', 'PASTE_ATTEMPT']),
        details: z.string().max(400).optional(),
      })
      .parse(req.body);

    const session = await prisma.testSession.findFirst({
      where: { id: body.sessionId, userId: req.user!.id, mode: 'CERTIFICATION' },
    });
    if (!session || session.used) {
      res.status(404).json({ error: 'Active certification session not found.' });
      return;
    }

    const newWarnings = session.warningsCount + 1;
    const disqualify = newWarnings >= 3;

    await prisma.$transaction([
      prisma.testSession.update({
        where: { id: session.id },
        data: { warningsCount: newWarnings, disqualified: disqualify || session.disqualified },
      }),
      prisma.suspiciousActivity.create({
        data: {
          userId: req.user!.id,
          sessionId: session.id,
          eventType: body.eventType,
          severity: disqualify ? 'HIGH' : body.eventType === 'PASTE_ATTEMPT' ? 'MEDIUM' : 'LOW',
          details: body.details || `Detected ${body.eventType} during ${session.certificationTier} certification exam.`,
        },
      }),
    ]);

    res.json({
      warningsCount: newWarnings,
      maxWarnings: 3,
      disqualified: disqualify,
      message: disqualify
        ? 'Maximum warnings exceeded. This certification attempt has been disqualified.'
        : `Warning ${newWarnings}/3: ${body.eventType.replace('_', ' ')} detected and logged.`,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/submit', submitLimiter, requireAuth, async (req, res, next) => {
  try {
    const body = z
      .object({
        sessionId: z.string().min(5),
        typedText: z.string().min(1).max(25000),
        durationSeconds: z.number().min(1).max(1800),
        totalErrors: z.number().min(0).max(10000).optional(),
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
        keystrokeIntervals: z.array(z.number()).max(5000).optional(),
      })
      .parse(req.body);

    const session = await prisma.testSession.findFirst({
      where: { id: body.sessionId, userId: req.user!.id, mode: 'CERTIFICATION' },
    });
    if (!session) {
      res.status(404).json({ error: 'Certification session not found.' });
      return;
    }
    if (session.used) {
      res.status(409).json({ error: 'This certification session was already submitted.' });
      return;
    }
    if (session.disqualified) {
      res.status(403).json({ error: 'This attempt was disqualified due to repeated anti-cheating violations.' });
      return;
    }

    const tiers = await getCertTiers();
    const tierConfig = tiers.find((t) => t.tier === session.certificationTier) || DEFAULT_CERT_TIERS[0];

    const stats = computeTypingStats({
      targetText: session.targetText,
      typedText: body.typedText,
      durationSeconds: Math.min(body.durationSeconds, session.durationSeconds),
      totalErrors: body.totalErrors,
      timeline: body.timeline,
    });

    const actualElapsedMs = Date.now() - session.startedAt.getTime();
    const flags = analyzeAntiCheat({
      expectedDurationSeconds: session.durationSeconds,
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
        userId: req.user!.id,
        sessionId: session.id,
        mode: 'CERTIFICATION',
        category: `CERT_${tierConfig.tier}`,
        durationSeconds: Math.round(Math.min(body.durationSeconds, session.durationSeconds)),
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
        isOfficialCert: true,
        isFlagged,
        flagReasonsJson: JSON.stringify(flags),
      },
    });

    if (flags.length > 0) {
      await prisma.suspiciousActivity.createMany({
        data: flags.map((f) => ({
          userId: req.user!.id,
          sessionId: session.id,
          eventType: f.eventType,
          severity: f.severity,
          details: f.details,
        })),
      });
    }

    const qualified =
      !isFlagged && stats.netWpm >= tierConfig.minWpm && stats.accuracy >= tierConfig.minAccuracy;

    let certificate = null;
    let newAchievements: string[] = [];

    if (qualified) {
      const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { fullName: true } });
      let certId = generateCertificateCode();
      while (await prisma.certificate.findUnique({ where: { certificateId: certId } })) {
        certId = generateCertificateCode();
      }

      certificate = await prisma.certificate.create({
        data: {
          certificateId: certId,
          userId: req.user!.id,
          fullName: user?.fullName || req.user!.fullName,
          tier: tierConfig.tier,
          title: tierConfig.label,
          wpm: stats.netWpm,
          accuracy: stats.accuracy,
          durationSeconds: result.durationSeconds,
          testResultId: result.id,
        },
      });
      await updateStreakAndXp(req.user!.id, 200);
      newAchievements = await checkAndAwardAchievements(req.user!.id);
    }

    res.status(201).json({
      qualified,
      isFlagged,
      flags,
      tier: tierConfig,
      stats,
      certificate,
      newAchievements,
      message: isFlagged
        ? 'Your test was flagged by anti-cheating verification and queued for admin review. No certificate was issued.'
        : qualified
          ? `Congratulations! You earned the ${tierConfig.label} Certificate!`
          : `You reached ${stats.netWpm} WPM at ${stats.accuracy}% accuracy. Required: ${tierConfig.minWpm}+ WPM and ${tierConfig.minAccuracy}%+ accuracy.`,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:certificateId/download', async (req, res, next) => {
  try {
    const cert = await prisma.certificate.findUnique({
      where: { certificateId: req.params.certificateId.toUpperCase() },
    });
    if (!cert) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }

    const pdfBuffer = await generateCertificatePdfBuffer(cert);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${cert.certificateId}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
});

// Public employer verification route
router.get('/verify/:certificateId', async (req, res, next) => {
  try {
    const cert = await prisma.certificate.findUnique({
      where: { certificateId: req.params.certificateId.trim().toUpperCase() },
      select: {
        certificateId: true,
        fullName: true,
        tier: true,
        title: true,
        wpm: true,
        accuracy: true,
        durationSeconds: true,
        issuedAt: true,
        revoked: true,
        revokedReason: true,
        revokedAt: true,
      },
    });
    if (!cert) {
      res.status(404).json({
        valid: false,
        error: 'No certificate matches this ID. Please double-check the Certificate ID and try again.',
      });
      return;
    }

    res.json({
      valid: !cert.revoked,
      certificate: cert,
      issuer: 'Typing Pro',
      disclaimer: CERT_DISCLAIMER,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
