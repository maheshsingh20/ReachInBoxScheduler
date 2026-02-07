import { Router } from 'express';
import multer from 'multer';
import { parse } from 'csv-parse/sync';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { emailQueue } from '../queue/emailQueue';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// Validation schemas
const scheduleEmailSchema = z.object({
  senderEmail: z.string().email(),
  subject: z.string().min(1),
  body: z.string().min(1),
  recipients: z.array(z.string().email()),
  startTime: z.string().datetime(),
  delayBetweenEmails: z.number().min(0),
});

// Schedule emails
router.post('/schedule', authenticate, async (req: AuthRequest, res) => {
  try {
    const data = scheduleEmailSchema.parse(req.body);
    const userId = req.user!.id;
    
    const { senderEmail, subject, body, recipients, startTime, delayBetweenEmails } = data;
    
    const scheduledEmails = [];
    let currentScheduleTime = new Date(startTime);
    
    for (const recipientEmail of recipients) {
      // Create email record
      const email = await prisma.email.create({
        data: {
          userId,
          senderEmail,
          recipientEmail,
          subject,
          body,
          scheduledTime: currentScheduleTime,
          status: 'SCHEDULED',
          jobId: '', // Will be updated after job creation
        },
      });
      
      // Calculate delay in milliseconds
      const delay = currentScheduleTime.getTime() - Date.now();
      
      // Add job to queue
      const job = await emailQueue.add(
        'send-email',
        {
          emailId: email.id,
          senderEmail,
          recipientEmail,
          subject,
          body,
        },
        {
          delay: Math.max(0, delay),
          jobId: email.id, // Use email ID as job ID for idempotency
        }
      );
      
      // Update email with job ID
      await prisma.email.update({
        where: { id: email.id },
        data: { jobId: job.id! },
      });
      
      scheduledEmails.push(email);
      
      // Increment schedule time for next email
      currentScheduleTime = new Date(currentScheduleTime.getTime() + delayBetweenEmails);
    }
    
    res.json({
      message: 'Emails scheduled successfully',
      count: scheduledEmails.length,
      emails: scheduledEmails,
    });
  } catch (error) {
    console.error('Error scheduling emails:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    
    res.status(500).json({ error: 'Failed to schedule emails' });
  }
});

// Parse CSV file
router.post('/parse-csv', authenticate, upload.single('file'), (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const fileContent = req.file.buffer.toString('utf-8');
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
    
    // Extract emails from CSV (assuming column named 'email' or first column)
    const emails: string[] = [];
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    for (const record of records) {
      const email = record.email || record.Email || Object.values(record)[0];
      if (email && typeof email === 'string' && emailRegex.test(email)) {
        emails.push(email);
      }
    }
    
    res.json({
      count: emails.length,
      emails: emails.slice(0, 100), // Return first 100 for preview
    });
  } catch (error) {
    console.error('Error parsing CSV:', error);
    res.status(500).json({ error: 'Failed to parse CSV file' });
  }
});

// Get scheduled emails
router.get('/scheduled', authenticate, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    
    const emails = await prisma.email.findMany({
      where: {
        userId,
        status: 'SCHEDULED',
      },
      orderBy: {
        scheduledTime: 'asc',
      },
    });
    
    res.json(emails);
  } catch (error) {
    console.error('Error fetching scheduled emails:', error);
    res.status(500).json({ error: 'Failed to fetch scheduled emails' });
  }
});

// Get sent emails
router.get('/sent', authenticate, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    
    const emails = await prisma.email.findMany({
      where: {
        userId,
        status: {
          in: ['SENT', 'FAILED'],
        },
      },
      orderBy: {
        sentAt: 'desc',
      },
    });
    
    res.json(emails);
  } catch (error) {
    console.error('Error fetching sent emails:', error);
    res.status(500).json({ error: 'Failed to fetch sent emails' });
  }
});

export default router;
