import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { OAuth2Client } from 'google-auth-library';
import { prisma } from '../db';
import { config } from '../config';
import { requireAuth, signToken } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimit';
import { sendEmail } from '../utils/email';

const router = Router();
const googleClient = config.googleClientId ? new OAuth2Client(config.googleClientId) : null;

const registerSchema = z.object({
  email: z.string().email().max(180),
  username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_.-]+$/, 'Username may only contain letters, numbers, _, ., -'),
  fullName: z.string().min(2).max(100),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const profileUpdateSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  bio: z.string().max(300).optional().nullable(),
  keyboardLayout: z.enum(['QWERTY', 'DVORAK', 'COLEMAK', 'AZERTY']).optional(),
  theme: z.enum(['light', 'dark']).optional(),
  typingTheme: z.string().min(2).max(40).optional(),
  soundEnabled: z.boolean().optional(),
  dailyReminder: z.boolean().optional(),
  reminderTime: z.string().regex(/^\d{2}:\d{2}$/).optional().nullable(),
  accessibility: z
    .object({
      fontSize: z.enum(['normal', 'large', 'xlarge']).optional(),
      highContrast: z.boolean().optional(),
      reducedMotion: z.boolean().optional(),
      dyslexiaFont: z.boolean().optional(),
    })
    .optional(),
});

function sanitizeUser(u: {
  id: string;
  email: string;
  username: string;
  fullName: string;
  role: string;
  emailVerified: boolean;
  avatarUrl: string | null;
  bio: string | null;
  keyboardLayout: string;
  theme: string;
  typingTheme: string;
  soundEnabled: boolean;
  dailyReminder: boolean;
  reminderTime: string | null;
  accessibilityJson: string;
  xp: number;
  currentLevel: number;
  currentStreak: number;
  longestStreak: number;
  createdAt: Date;
}) {
  let accessibility = {};
  try {
    accessibility = JSON.parse(u.accessibilityJson || '{}');
  } catch {
    accessibility = {};
  }
  return {
    id: u.id,
    email: u.email,
    username: u.username,
    fullName: u.fullName,
    role: u.role,
    emailVerified: u.emailVerified,
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    keyboardLayout: u.keyboardLayout,
    theme: u.theme,
    typingTheme: u.typingTheme,
    soundEnabled: u.soundEnabled,
    dailyReminder: u.dailyReminder,
    reminderTime: u.reminderTime,
    accessibility,
    xp: u.xp,
    currentLevel: u.currentLevel,
    currentStreak: u.currentStreak,
    longestStreak: u.longestStreak,
    createdAt: u.createdAt,
  };
}

router.get('/config', (_req, res) => {
  const googleEnabled = Boolean(config.googleClientId);
  res.json({
    googleEnabled,
    googleClientId: config.googleClientId || null,
  });
});

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const email = data.email.toLowerCase().trim();
    const username = data.username.trim();

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
    });
    if (existing) {
      res.status(409).json({
        error: existing.email === email ? 'An account with this email already exists.' : 'Username is already taken.',
      });
      return;
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await prisma.user.create({
      data: {
        email,
        username,
        fullName: data.fullName.trim(),
        passwordHash,
      },
    });

    const verifyToken = crypto.randomBytes(32).toString('hex');
    await prisma.emailToken.create({
      data: {
        userId: user.id,
        token: verifyToken,
        type: 'VERIFY_EMAIL',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const previewUrl = `${config.publicAppUrl.replace(/\/$/, '')}/verify-email?token=${verifyToken}`;
    const emailResult = await sendEmail({
      to: user.email,
      subject: 'Verify your Typing Pro email',
      html: `<p>Hi ${user.fullName},</p><p>Welcome to Typing Pro! Please verify your email address:</p><p><a href="${previewUrl}">${previewUrl}</a></p>`,
      previewUrl,
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: sanitizeUser(user),
      verificationPreviewUrl: emailResult.devPreviewUrl,
      message: 'Account created! Please check your email to verify your address.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const email = data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.passwordHash) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (user.suspended) {
      res.status(403).json({ error: 'This account has been suspended. Please contact support.' });
      return;
    }

    const ok = await bcrypt.compare(data.password, user.passwordHash);
    if (!ok) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/google', authLimiter, async (req, res, next) => {
  try {
    if (!googleClient || !config.googleClientId) {
      res.status(503).json({
        error: 'Google Sign-In is not configured on this server yet. Add GOOGLE_CLIENT_ID to server/.env to enable it.',
      });
      return;
    }

    const { credential } = z.object({ credential: z.string().min(10, 'Missing Google ID token.') }).parse(req.body);

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: config.googleClientId,
      });
      payload = ticket.getPayload();
    } catch {
      res.status(401).json({
        error: 'Google authentication failed: invalid or expired ID token. Please try signing in again.',
      });
      return;
    }

    if (!payload?.email || !payload.sub) {
      res.status(401).json({ error: 'Google account did not return a valid email identity.' });
      return;
    }
    if (payload.email_verified === false) {
      res.status(403).json({ error: 'Your Google account email must be verified before signing in.' });
      return;
    }

    const email = payload.email.toLowerCase().trim();
    let user = await prisma.user.findFirst({
      where: { OR: [{ googleId: payload.sub }, { email }] },
    });

    if (user?.suspended) {
      res.status(403).json({ error: 'This account has been suspended. Please contact support.' });
      return;
    }

    let isNewUser = false;
    if (!user) {
      isNewUser = true;
      const baseUsername = email.split('@')[0].replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 22) || 'typist';
      let uniqueUsername = baseUsername;
      for (let attempt = 0; attempt < 5; attempt++) {
        const taken = await prisma.user.findUnique({ where: { username: uniqueUsername }, select: { id: true } });
        if (!taken) break;
        uniqueUsername = `${baseUsername}_${crypto.randomBytes(2).toString('hex')}`;
      }
      if (await prisma.user.findUnique({ where: { username: uniqueUsername }, select: { id: true } })) {
        uniqueUsername = `${baseUsername}_${crypto.randomBytes(4).toString('hex')}`;
      }

      user = await prisma.user.create({
        data: {
          email,
          username: uniqueUsername,
          fullName: (payload.name || baseUsername).trim().slice(0, 100),
          googleId: payload.sub,
          avatarUrl: payload.picture || null,
          emailVerified: true,
        },
      });
    } else if (!user.googleId || (!user.emailVerified && payload.email_verified) || (!user.avatarUrl && payload.picture)) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: user.googleId || payload.sub,
          emailVerified: true,
          avatarUrl: user.avatarUrl || payload.picture || null,
        },
      });
    }

    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user), isNewUser });
  } catch (err) {
    next(err);
  }
});

router.post('/verify-email', async (req, res, next) => {
  try {
    const { token } = z.object({ token: z.string().min(10) }).parse(req.body);
    const record = await prisma.emailToken.findUnique({ where: { token } });

    if (!record || record.type !== 'VERIFY_EMAIL' || record.used || record.expiresAt < new Date()) {
      res.status(400).json({ error: 'This verification link is invalid or has expired.' });
      return;
    }

    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { emailVerified: true } }),
      prisma.emailToken.update({ where: { id: record.id }, data: { used: true } }),
    ]);

    res.json({ message: 'Email verified successfully! Your account is now confirmed.' });
  } catch (err) {
    next(err);
  }
});

router.post('/resend-verification', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (user.emailVerified) {
      res.json({ message: 'Your email is already verified.' });
      return;
    }

    const verifyToken = crypto.randomBytes(32).toString('hex');
    await prisma.emailToken.create({
      data: {
        userId: user.id,
        token: verifyToken,
        type: 'VERIFY_EMAIL',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const previewUrl = `${config.publicAppUrl.replace(/\/$/, '')}/verify-email?token=${verifyToken}`;
    const emailResult = await sendEmail({
      to: user.email,
      subject: 'Verify your Typing Pro email',
      html: `<p>Hi ${user.fullName},</p><p>Click below to verify your email:</p><p><a href="${previewUrl}">${previewUrl}</a></p>`,
      previewUrl,
    });

    res.json({
      message: 'Verification link generated.',
      verificationPreviewUrl: emailResult.devPreviewUrl,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', authLimiter, async (req, res, next) => {
  try {
    const { email } = z.object({ email: z.string().email() }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });

    let resetPreviewUrl: string | undefined;
    if (user) {
      const resetToken = crypto.randomBytes(32).toString('hex');
      await prisma.emailToken.create({
        data: {
          userId: user.id,
          token: resetToken,
          type: 'RESET_PASSWORD',
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      const previewUrl = `${config.publicAppUrl.replace(/\/$/, '')}/reset-password?token=${resetToken}`;
      const result = await sendEmail({
        to: user.email,
        subject: 'Reset your Typing Pro password',
        html: `<p>Hi ${user.fullName},</p><p>Use this link within 1 hour to reset your password:</p><p><a href="${previewUrl}">${previewUrl}</a></p>`,
        previewUrl,
      });
      resetPreviewUrl = result.devPreviewUrl;
    }

    res.json({
      message: 'If an account matches that email, a password reset link has been sent.',
      resetPreviewUrl,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', authLimiter, async (req, res, next) => {
  try {
    const { token, password } = z
      .object({ token: z.string().min(10), password: z.string().min(8).max(128) })
      .parse(req.body);

    const record = await prisma.emailToken.findUnique({ where: { token } });
    if (!record || record.type !== 'RESET_PASSWORD' || record.used || record.expiresAt < new Date()) {
      res.status(400).json({ error: 'This password reset link is invalid or has expired.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      prisma.emailToken.update({ where: { id: record.id }, data: { used: true } }),
    ]);

    res.json({ message: 'Password updated successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const data = profileUpdateSchema.parse(req.body);
    const current = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!current) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    let mergedAccessibility = {};
    try {
      mergedAccessibility = JSON.parse(current.accessibilityJson || '{}');
    } catch {
      mergedAccessibility = {};
    }
    if (data.accessibility) {
      mergedAccessibility = { ...mergedAccessibility, ...data.accessibility };
    }

    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        fullName: data.fullName ?? current.fullName,
        bio: data.bio === undefined ? current.bio : data.bio,
        keyboardLayout: data.keyboardLayout ?? current.keyboardLayout,
        theme: data.theme ?? current.theme,
        typingTheme: data.typingTheme ?? current.typingTheme,
        soundEnabled: data.soundEnabled ?? current.soundEnabled,
        dailyReminder: data.dailyReminder ?? current.dailyReminder,
        reminderTime: data.reminderTime === undefined ? current.reminderTime : data.reminderTime,
        accessibilityJson: JSON.stringify(mergedAccessibility),
      },
    });

    res.json({ user: sanitizeUser(updated), message: 'Profile updated.' });
  } catch (err) {
    next(err);
  }
});

export default router;
