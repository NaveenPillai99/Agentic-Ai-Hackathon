import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { PORT, CORS_ORIGINS, UPLOADS_DIR } from './config';
import { runSeed } from './db/seed';
import { healthRouter } from './routes/health';
import { authRouter } from './routes/auth';
import { eventsRouter } from './routes/events';
import { casesRouter } from './routes/cases';
import { documentsRouter } from './routes/documents';
import { issuesRouter } from './routes/issues';
import { securityHeaders, rateLimiter } from './middleware/security';
import { notFoundHandler, errorHandler } from './middleware/errorHandler';

runSeed();

const app = express();

app.use(securityHeaders);
app.use(rateLimiter);

app.use(
  cors({
    origin: CORS_ORIGINS,
  })
);
app.use(express.json());
app.use(morgan('dev'));

// Uploaded documents are served back statically for convenience (e.g. an
// insurer view could link straight to an uploaded file).
app.use('/uploads', express.static(UPLOADS_DIR));

// Root API Welcome & Status endpoint
app.get('/', (_req, res) => {
  res.json({
    service: 'Care Mediator REST API Microservice',
    status: 'online',
    version: '1.0.0',
    webAppUrl: 'http://localhost:3000',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth/token',
      cases: '/api/cases',
      events: '/api/events/stream',
    },
  });
});

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/events', eventsRouter);
app.use('/api/cases', casesRouter);
app.use('/api/cases/:caseId/documents', documentsRouter);
app.use('/api/cases/:caseId/issues', issuesRouter);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Care Mediator backend listening on http://localhost:${PORT}`);
  console.log(`Allowed CORS origins: ${CORS_ORIGINS.join(', ')}`);
});
