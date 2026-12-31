import dotenv from 'dotenv';
dotenv.config();

function normalizeOrigin(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

const rawClientUrls = process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5174';
const allowedOrigins = Array.from(
  new Set(
    rawClientUrls
      .split(',')
      .map(normalizeOrigin)
      .filter(Boolean),
  ),
);

export const config = {
  env: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 4000),
  clientUrl: rawClientUrls,
  allowedOrigins,
  publicAppUrl: normalizeOrigin(
    process.env.PUBLIC_APP_URL || allowedOrigins[0] || 'http://localhost:5173',
  ),
  jwtSecret: (() => {
    if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
      console.warn('[Security] WARNING: JWT_SECRET is not set in production environment!');
    }
    return process.env.JWT_SECRET || 'tm-dev-fallback-secret-change-me-please-2026';
  })(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  googleClientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'Typing Pro <no-reply@typingpro.com>',
  },
};

export function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true; // same-origin, curl, server-to-server health checks
  const clean = normalizeOrigin(origin);
  return config.allowedOrigins.includes(clean);
}

export interface CertTierConfig {
  tier: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND';
  label: string;
  minWpm: number;
  minAccuracy: number;
  durationSeconds: number;
  color: string;
  description: string;
}

export const DEFAULT_CERT_TIERS: CertTierConfig[] = [
  {
    tier: 'BRONZE',
    label: 'Bronze Typist',
    minWpm: 25,
    minAccuracy: 90,
    durationSeconds: 60,
    color: '#cd7f32',
    description: 'Foundational touch typing speed and reliable accuracy.',
  },
  {
    tier: 'SILVER',
    label: 'Silver Typist',
    minWpm: 40,
    minAccuracy: 93,
    durationSeconds: 60,
    color: '#94a3b8',
    description: 'Confident everyday typing suitable for office and academic work.',
  },
  {
    tier: 'GOLD',
    label: 'Gold Typist',
    minWpm: 60,
    minAccuracy: 95,
    durationSeconds: 120,
    color: '#d4a843',
    description: 'Professional typing speed with strong consistency and low error rates.',
  },
  {
    tier: 'PLATINUM',
    label: 'Platinum Typist',
    minWpm: 80,
    minAccuracy: 97,
    durationSeconds: 120,
    color: '#38bdf8',
    description: 'High-efficiency executive and technical typing mastery.',
  },
  {
    tier: 'DIAMOND',
    label: 'Diamond Typist',
    minWpm: 100,
    minAccuracy: 98,
    durationSeconds: 180,
    color: '#a78bfa',
    description: 'Elite mastery — top-tier speed paired with near-flawless precision.',
  },
];

export const CERT_DISCLAIMER =
  'This certificate is a platform-issued skill assessment by Typing Pro and does not represent an externally accredited academic or government qualification.';
