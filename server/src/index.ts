import http from 'node:http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config, isOriginAllowed } from './config';
import { prisma } from './db';
import { apiLimiter } from './middleware/rateLimit';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth';
import lessonsRoutes from './routes/lessons';
import testsRoutes from './routes/tests';
import gamesRoutes from './routes/games';
import dashboardRoutes from './routes/dashboard';
import certificatesRoutes from './routes/certificates';
import leaderboardRoutes from './routes/leaderboard';
import contentRoutes from './routes/content';
import adminRoutes from './routes/admin';
import { initMultiplayerSocket } from './socket/multiplayer';
import { ensureCatalogIntegrity } from './utils/bootstrap';

const app = express();
const server = http.createServer(app);

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        console.warn(`[CORS] Blocked origin: ${origin}`);
        callback(new Error(`Origin ${origin} is not allowed by CORS`));
      }
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiLimiter);

app.get('/api/health', async (_req, res) => {
  let dbStatus = 'ok';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (err) {
    dbStatus = 'error';
    console.error('[Health] DB check failed:', (err as Error).message);
  }
  res.status(dbStatus === 'ok' ? 200 : 503).json({
    status: dbStatus === 'ok' ? 'ok' : 'degraded',
    database: dbStatus,
    service: 'Typing Pro API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/lessons', lessonsRoutes);
app.use('/api/tests', testsRoutes);
app.use('/api/games', gamesRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/certificates', certificatesRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/admin', adminRoutes);

app.use(errorHandler);

initMultiplayerSocket(server);

server.listen(config.port, '0.0.0.0', () => {
  console.log(`Typing Pro API listening on port ${config.port}`);
  console.log(`Allowed CORS origins: ${config.allowedOrigins.join(', ')}`);
  console.log(`Socket.IO multiplayer server attached.`);
  void ensureCatalogIntegrity();
});
