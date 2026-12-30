import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { getDatabaseInfo } from './db/database.js';
import { getActiveAiStatus } from './services/studentStateService.js';
import authRoutes from './routes/authRoutes.js';
import careerRoutes from './routes/careerRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import roadmapRoutes from './routes/roadmapRoutes.js';
import quizRoutes from './routes/quizRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import learningRoutes from './routes/learningRoutes.js';
import practiceRoutes from './routes/practiceRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIST_DIR = path.resolve(__dirname, '../../frontend/dist');

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: config.corsOrigin === '*' ? true : config.corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      app: 'Skill Nova',
      tagline: "Don't Just Learn More. Learn What You're Missing.",
      database: getDatabaseInfo(),
      ai: getActiveAiStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/careers', careerRoutes);
  app.use('/api/resume', resumeRoutes);
  app.use('/api/roadmap', roadmapRoutes);
  app.use('/api/quizzes', quizRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/learn', learningRoutes);
  app.use('/api/practice', practiceRoutes);
  app.use('/api', analyticsRoutes);

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (fs.existsSync(path.join(FRONTEND_DIST_DIR, 'index.html'))) {
    app.use(express.static(FRONTEND_DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(FRONTEND_DIST_DIR, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Invalid JSON request payload.' });
    }
    const status = err.statusCode || 500;
    return res.status(status).json({
      error: err.message || 'An unexpected server error occurred.',
    });
  });

  return app;
}
