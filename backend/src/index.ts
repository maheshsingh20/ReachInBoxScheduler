import express from 'express';
import cors from 'cors';
import passport from 'passport';
import { config } from './config';
import authRoutes from './routes/auth';
import emailRoutes from './routes/emails';
import './queue/emailWorker'; // Start worker

const app = express();

// Middleware
app.use(cors({
  origin: config.frontend.url,
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/emails', emailRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(config.port, () => {
  console.log(`🚀 Server running on http://localhost:${config.port}`);
  console.log(`📧 Email worker active with concurrency: ${config.worker.concurrency}`);
  console.log(`⏱️  Min delay between emails: ${config.worker.minDelayBetweenEmails}ms`);
  console.log(`📊 Max emails per hour per sender: ${config.worker.maxEmailsPerHourPerSender}`);
});
