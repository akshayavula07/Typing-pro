import http from 'node:http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config';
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

const app = express();
const server = http.createServer(app);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: config.clientUrl.split(',').map((s) => s.trim()),
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Typing Pro API', timestamp: new Date().toISOString() });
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

server.listen(config.port, () => {
  console.log(`Typing Pro API running on http://localhost:${config.port}`);
  console.log(`Socket.IO multiplayer server attached.`);
});
