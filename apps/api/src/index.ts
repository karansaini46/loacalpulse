import 'dotenv/config';
import * as Sentry from '@sentry/node';

// Initialize Sentry before any other imports
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'development',
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  });
}
import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { healthRouter } from './routes/health';
import { authRouter } from './routes/auth';
import { organizationsRouter } from './routes/organizations';
import { errorHandler } from './middleware/error.middleware';
import { webhooksRouter } from './routes/webhooks';
import { billingRouter } from './routes/billing';
import { sitesRouter } from './routes/sites';
import { incidentsRouter } from './routes/incidents';
import { alertConfigsRouter } from './routes/alert-configs';
import { scriptRouter } from './routes/script';
import { collectRouter } from './routes/collect';
import { seoRouter } from './routes/seo';
import { reviewsRouter } from './routes/reviews';
import { reviewResponsesRouter } from './routes/review-responses';
import { appointmentsRouter } from './routes/appointments';
import { reminderSettingsRouter } from './routes/reminder-settings';
import bookingRouter from './routes/booking';
import analyticsAppointmentsRouter from './routes/analytics-appointments';
const app = express();

app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL }));

// Webhooks need raw body
app.use('/api/webhooks', webhooksRouter);

app.use(express.json());

// Routes
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/organizations', organizationsRouter);
app.use('/api/billing', billingRouter);
app.use('/api/sites', sitesRouter);
app.use('/api/incidents', incidentsRouter);
app.use('/api/alert-configs', alertConfigsRouter);
app.use('/api/seo', seoRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/reviews', reviewResponsesRouter);
app.use('/api/appointments/reminder-settings', reminderSettingsRouter);
app.use('/api/appointments', analyticsAppointmentsRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/book', bookingRouter);
app.use('/', scriptRouter);
app.use('/collect', collectRouter);

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'The requested resource was not found'
    },
    timestamp: new Date().toISOString()
  });
});

// Sentry error handler (must be before custom error handler)
if (process.env.SENTRY_DSN) {
  Sentry.setupExpressErrorHandler(app);
}

// Global error handler
app.use(errorHandler);

const port = env.PORT;

import { monitorService } from './services/monitor.service';
import './workers/uptime.worker';
import './workers/analytics.worker';
import './workers/serp.worker';
import { initializeReviewWorker } from './workers/review.worker';
import { initializeReminderWorker } from './workers/reminder.worker';

const server = app.listen(port, () => {
  console.log(`API server listening on port ${port}`);
  
  // Initialize the monitor orchestrator (schedule jobs, listen to pub/sub)
  monitorService.initializeWorker().catch(err => {
    console.error('Failed to initialize monitor service:', err);
  });

  initializeReviewWorker().catch(err => {
    console.error('Failed to initialize review worker:', err);
  });
  
  initializeReminderWorker().catch(err => {
    console.error('Failed to initialize reminder worker:', err);
  });
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
