# Typing Pro – From Beginner to Pro

A complete, full-stack web application designed to help users master touch typing from scratch and progress to professional speed through structured lessons, interactive finger guidance, playable typing games, real-time multiplayer races, timed assessments, AI-powered personalized coaching, leaderboards, and verifiable downloadable PDF certificates.

Designed and Developed by **Akshay Avula**.

---

## Features Overview

- **Premium UI/UX**: Navy blue, white & purple design system with light/dark mode, custom typing themes, smooth animations, responsive layouts, and accessibility settings (text sizing, high contrast, dyslexia-friendly spacing, reduced motion).
- **Authentication & Profiles**: Secure JWT + bcrypt auth, registration, login, email verification, forgot/reset password flow, Google Sign-In endpoint (ready for `GOOGLE_CLIENT_ID`), individual profiles, and automatic progress saving.
- **Alphabet, Word, Sentence & Code Practice**: Color-coded interactive virtual keyboard with **QWERTY, Dvorak, Colemak, and AZERTY** layouts plus a dual-hand finger placement guide. Covers A–Z lower/upper, home/top/bottom rows, numbers, punctuation, 4 vocabulary tiers, random word generator, weak-key drills, custom texts, stories, programming code, and business emails.
- **7 Fully Playable Typing Games**:
  1. Word Rain
  2. Typing Racer
  3. Word Shooter
  4. Speed Challenge
  5. Alphabet Challenge
  6. Word Puzzle
  7. Real-Time Multiplayer Typing Race (**Socket.IO**)
- **Timer-Based Typing Tests**: 15s, 30s, 1m, 2m, 3m, 5m, 10m, and custom durations with live Gross WPM, Net WPM, CPM, Accuracy, Consistency, Recharts analytics graph, server-side score verification, and CSV report export.
- **Beginner-to-Pro Learning Roadmap (Levels 1–10)**: Unlocks progressively based on actual completed lessons, speed, and accuracy.
- **AI-Powered Personal Coach**: Tracks per-key error frequencies in the database, identifies weak keys, adapts difficulty, and builds personalized daily practice plans.
- **Certification System**: Bronze (25+ WPM / 90%), Silver (40+ / 93%), Gold (60+ / 95%), Platinum (80+ / 97%), Diamond (100+ / 98%). Generates downloadable executive navy-and-gold **PDF certificates** with **QR codes** and a public verification portal (`/verify/:certId`). Clearly labeled as platform-issued skill assessments.
- **Anti-Cheating Engine**: Blocks copy/paste, monitors tab switches/focus loss with warning escalation and disqualification, analyzes inter-keystroke variance for bots, generates randomized passages server-side, and logs suspicious activities for admin review.
- **Leaderboards, Achievements & Admin Center**: Global, daily, weekly, monthly, friends, speed & accuracy rankings; daily challenges; XP & badges; full RBAC Admin Dashboard.
- **Zero Fabricated User Stats**: Seeded with curriculum lessons, game configs, achievements, and an admin account only — every metric shown on dashboards, leaderboards, and admin analytics comes strictly from real user activity.

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide Icons, Socket.IO Client, QRCode
- **Backend**: Node.js, Express.js, TypeScript, Socket.IO, Zod, Helmet, Express Rate Limit, Bcrypt, JWT, PDFKit, QRCode, Nodemailer
- **Database**: Prisma ORM (SQLite zero-config for local dev; `prisma/schema.postgresql.prisma` + `docker-compose.yml` included for PostgreSQL production)

---

## Quick Start (Local Development)

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment

Copy `.env.example` values into `server/.env` (a ready-to-run dev `server/.env` is already included using SQLite `file:./dev.db`).

### 3. Push Schema & Seed Curriculum

```bash
cd server
npx prisma generate
npx prisma db push
npm run db:seed
cd ..
```

Default seeded Admin credentials (change immediately in production!):
- Email: `admin@typingmaster.com`
- Password: `AdminPassword123!`

### 4. Run Frontend & Backend

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API & Socket.IO: `http://localhost:4000`

---

## Switching to PostgreSQL (Production)

1. Start PostgreSQL (e.g. via Docker):
   ```bash
   docker compose up -d
   ```
2. Replace `server/prisma/schema.prisma` with `server/prisma/schema.postgresql.prisma`.
3. Update `DATABASE_URL` in `server/.env`:
   ```env
   DATABASE_URL="postgresql://typingmaster:typingmaster_secret@localhost:5432/typingmaster?schema=public"
   ```
4. Apply migrations and seed:
   ```bash
   cd server
   npx prisma generate
   npx prisma migrate dev --name init
   npm run db:seed
   ```

---

## Build & Tests

```bash
# Run backend unit tests (WPM math, anti-cheat, bcrypt/JWT, PDF/QR generation)
npm test

# Build production bundles for server & client
npm run build
```

---

## License & Credit

© Typing Pro. All Rights Reserved.  
Designed and Developed by **Akshay Avula**.
