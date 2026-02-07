# Demo Script (5 minutes)

## Introduction (30 seconds)
"Hi, I'm demonstrating the ReachInbox Email Scheduler - a production-grade system built with BullMQ, Redis, and React."

## 1. Architecture Overview (1 minute)
Show README.md and explain:
- Express.js backend with BullMQ for job scheduling
- PostgreSQL for persistence
- Redis for queue and rate limiting
- React frontend with Tailwind CSS
- No cron jobs - all scheduling via BullMQ delayed jobs

## 2. Login Flow (30 seconds)
- Open http://localhost:5173
- Click "Continue with Google"
- Show successful login
- Point out user profile in header (name, email, avatar)

## 3. Compose & Schedule Emails (1.5 minutes)
- Click "Compose New Email"
- Fill in form:
  - Sender: test@example.com
  - Subject: "Test Campaign"
  - Body: "Hello, this is a test email"
  - Upload CSV with 5-10 test emails
  - Show email count detected
  - Set start time: 2 minutes from now
  - Delay between emails: 5000ms (5 seconds)
- Click "Schedule Emails"
- Show success toast

## 4. View Scheduled Emails (30 seconds)
- Show "Scheduled Emails" tab
- Point out:
  - All emails listed with recipients
  - Scheduled times incrementing by 5 seconds
  - Status showing "SCHEDULED"
  - Real-time updates (auto-refresh every 5 seconds)

## 5. Restart Persistence Demo (1 minute)
- Go to backend terminal
- Stop server (Ctrl+C)
- Wait 10 seconds
- Restart server: `npm run dev`
- Show worker reconnects
- Go back to frontend
- Show scheduled emails still there
- Explain: "Jobs persisted in Redis, metadata in PostgreSQL"

## 6. Watch Emails Send (1 minute)
- Wait for scheduled time to arrive
- Watch emails move from "Scheduled" to "Sent" tab
- Show "Sent Emails" tab:
  - Sent timestamps
  - Status (SENT/FAILED)
  - Green checkmarks for successful sends
- Open backend terminal
- Show worker logs with email sending messages
- Show Ethereal preview URLs in logs

## 7. Rate Limiting Explanation (30 seconds)
Show in code or explain:
- Worker concurrency: 5 jobs in parallel
- Min delay: 2 seconds between sends (BullMQ limiter)
- Hourly limit: 200 emails per sender (Redis counters)
- When limit hit, jobs delayed to next hour
- Safe across multiple workers

## Closing (30 seconds)
"This system handles:
- Persistent scheduling without cron
- Restart resilience
- Rate limiting at scale
- Multi-sender support
- Clean React dashboard with real-time updates

All code is on GitHub. Thank you!"

## Bonus: Show Code (if time permits)
- `backend/src/queue/emailWorker.ts` - Rate limiting logic
- `backend/src/routes/emails.ts` - Scheduling API
- `frontend/src/components/ComposeModal.tsx` - UI component
