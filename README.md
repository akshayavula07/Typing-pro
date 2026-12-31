# Typing Pro – From Beginner to Pro

Full-stack touch-typing learning, practice, arcade/multiplayer games, timed assessments, AI coaching, analytics, leaderboards, and verifiable PDF certification platform.

Designed and Developed by **Akshay Avula**.

- **Production Frontend (Vercel)**: https://typing-pro-client.vercel.app
- **Production Backend (Render)**: https://typing-pro-indq.onrender.com
- **Support**: `akshavavula07@gmail.com`

---

## Key Features

- **Structured Learning System**: A–Z lowercase & uppercase, home/top/bottom rows, numbers, special characters, Beginner/Intermediate/Advanced/Professional word tiers, sentences, paragraphs, stories, code snippets, business emails, custom text, and Levels 1–10 automatic progression.
- **Interactive Virtual Keyboard**: Color-coded keys + dual-hand SVG finger placement guide supporting **QWERTY, Dvorak, Colemak, and AZERTY**.
- **Timed Speed Tests**: 15s, 30s, 60s, 120s, 180s, 300s, 600s, and custom timer with live WPM, CPM, accuracy, character highlighting, copy/paste blocking, server-side validation, Recharts timeline report, and CSV export.
- **8 Playable Typing Games**: Word Rain (Falling Words), Typing Racer, Word Shooter, Speed Challenge, Word Survival, Alphabet Challenge, Word Puzzle, and Real-Time Multiplayer Race (**Socket.IO**), complete with **mute & volume slider controls** and DB leaderboards.
- **Certification System**: Bronze–Diamond exams with anti-cheating controls, downloadable navy-and-gold **PDF certificates**, unique IDs (`TP-YYYY-XXXXXX`), embedded **QR codes**, and public verification (`/verify/:certId`).
- **Authentication & Profiles**: Email/password register & login, Google Sign-In/Sign-Up (`@react-oauth/google` + backend `google-auth-library` verification), email verification, forgot/reset password, JWT auth, profiles, themes, and accessibility options.
- **Dashboard & Analytics**: Daily practice history, dedicated **WPM** and **Accuracy %** Recharts graphs, daily streaks, achievements/badges, personal bests, global & friends leaderboards, and AI weak-key coaching.
- **Admin Control Center**: RBAC panel for analytics, users, lessons CRUD, games toggles, certificate verification/revocation, anti-cheat logs, feedback queue, and site content.

---

## Local Development

```bash
npm run install:all
cd server && npm run db:push && npm run db:seed && cd ..
npm run dev
```

- Frontend: `http://127.0.0.1:5174` (`strictPort: true`)
- Backend API & Socket.IO: `http://localhost:4000`
- Local dev uses SQLite (`file:./dev.db`) automatically via `server/scripts/prepare-prisma.mjs`.

---

## Production Deployment (Vercel + Render + PostgreSQL)

### 1. Backend on Render (`https://typing-pro-indq.onrender.com`)
A ready-to-use Blueprint is included in `render.yaml`. Or configure manually:
- **Root Directory**: `server`
- **Build Command**: `npm install && node scripts/prepare-prisma.mjs && npx prisma generate && npm run build`
- **Start Command**: `node scripts/prepare-prisma.mjs && npx prisma db push --skip-generate && npm run start`
- **Health Check Path**: `/api/health`
- **Environment Variables**:
  - `NODE_ENV=production`
  - `DATABASE_URL=postgresql://...` *(your Render PostgreSQL External/Internal URL)*
  - `JWT_SECRET=<strong-random-secret>`
  - `CLIENT_URL=https://typing-pro-client.vercel.app`
  - `PUBLIC_APP_URL=https://typing-pro-client.vercel.app`
  - `GOOGLE_CLIENT_ID=<your-google-oauth-client-id>`
  - `ADMIN_EMAIL`, `ADMIN_PASSWORD` *(for initial seed: run `npm run db:seed` once in Render Shell)*
  - Optional: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`

> `server/scripts/prepare-prisma.mjs` automatically switches `prisma/schema.prisma` to PostgreSQL whenever `DATABASE_URL` begins with `postgres://` or `postgresql://`, so local SQLite development and Render PostgreSQL production both work seamlessly from the same repository.

### 2. Frontend on Vercel (`https://typing-pro-client.vercel.app`)
`client/vercel.json` is included to rewrite all routes to `/index.html` and eliminate 404s on page refresh or direct links (`/practice`, `/verify/...`, etc.).
- **Root Directory**: `client`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_API_URL=https://typing-pro-indq.onrender.com`
  - `VITE_SOCKET_URL=https://typing-pro-indq.onrender.com`
  - `VITE_GOOGLE_CLIENT_ID=<your-google-oauth-client-id>`

### 3. Google Cloud Console OAuth Origins
Under **APIs & Services → Credentials → OAuth 2.0 Client ID → Authorized JavaScript origins**, add:
- `https://typing-pro-client.vercel.app`
- `http://127.0.0.1:5174`

---

## Testing & Verification

```bash
npm test      # Backend unit tests (WPM math, anti-cheat, JWT/bcrypt, PDF+QR generation)
npm run build # Full client & server TypeScript/Vite production builds
```

---

© Typing Pro. All Rights Reserved.  
Designed and Developed by **Akshay Avula**.
