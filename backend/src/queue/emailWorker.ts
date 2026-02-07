import { Worker, Job } from 'bullmq';
import { redis } from '../lib/redis';
import { prisma } from '../lib/prisma';
import { sendEmail } from '../lib/email';
import { config } from '../config';
import { EmailJobData } from './emailQueue';

// Rate limiting helper
const getRateLimitKey = (senderEmail: string): string => {
  const now = new Date();
  const hourWindow = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}`;
  return `rate_limit:${hourWindow}:${senderEmail}`;
};

const checkAndIncrementRateLimit = async (senderEmail: string): Promise<boolean> => {
  const key = getRateLimitKey(senderEmail);
  const current = await redis.incr(key);
  
  if (current === 1) {
    await redis.expire(key, 3600); // Expire after 1 hour
  }
  
  return current <= config.worker.maxEmailsPerHourPerSender;
};

export const emailWorker = new Worker<EmailJobData>(
  'email-queue',
  async (job: Job<EmailJobData>) => {
    const { emailId, senderEmail, recipientEmail, subject, body } = job.data;
    
    console.log(`📨 Processing email job ${job.id} for ${recipientEmail}`);
    
    // Check rate limit
    const withinLimit = await checkAndIncrementRateLimit(senderEmail);
    
    if (!withinLimit) {
      console.log(`⏸️  Rate limit reached for ${senderEmail}, delaying job`);
      
      // Delay job to next hour
      const delay = 3600 * 1000; // 1 hour
      await job.moveToDelayed(Date.now() + delay, job.token!);
      
      throw new Error('Rate limit exceeded, job delayed to next hour');
    }
    
    // Update status to SENDING
    await prisma.email.update({
      where: { id: emailId },
      data: { status: 'SENDING' },
    });
    
    try {
      // Send email
      await sendEmail({
        from: senderEmail,
        to: recipientEmail,
        subject,
        html: body,
      });
      
      // Update status to SENT
      await prisma.email.update({
        where: { id: emailId },
        data: {
          status: 'SENT',
          sentAt: new Date(),
        },
      });
      
      console.log(`✅ Email sent successfully to ${recipientEmail}`);
    } catch (error) {
      console.error(`❌ Failed to send email to ${recipientEmail}:`, error);
      
      // Update status to FAILED
      await prisma.email.update({
        where: { id: emailId },
        data: {
          status: 'FAILED',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        },
      });
      
      throw error;
    }
  },
  {
    connection: redis,
    concurrency: config.worker.concurrency,
    limiter: {
      max: 1,
      duration: config.worker.minDelayBetweenEmails,
    },
  }
);

emailWorker.on('completed', (job) => {
  console.log(`✅ Job ${job.id} completed`);
});

emailWorker.on('failed', (job, err) => {
  console.error(`❌ Job ${job?.id} failed:`, err.message);
});

emailWorker.on('error', (err) => {
  console.error('❌ Worker error:', err);
});

console.log('✅ Email worker started with concurrency:', config.worker.concurrency);
