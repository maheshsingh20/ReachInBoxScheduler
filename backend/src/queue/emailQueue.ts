import { Queue } from 'bullmq';
import { redis } from '../lib/redis';
import { config } from '../config';

export interface EmailJobData {
  emailId: string;
  senderEmail: string;
  recipientEmail: string;
  subject: string;
  body: string;
}

export const emailQueue = new Queue<EmailJobData>('email-queue', {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: {
      count: 1000,
      age: 24 * 3600,
    },
    removeOnFail: {
      count: 5000,
    },
  },
});

emailQueue.on('error', (err) => {
  console.error('❌ Email queue error:', err);
});

console.log('✅ Email queue initialized');
