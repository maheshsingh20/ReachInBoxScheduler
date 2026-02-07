# ReachInbox Email Scheduler

A production-grade email scheduler service with BullMQ, Redis, and a React dashboard.

## Architecture Overview

### Backend Architecture
- **Express.js** API server with TypeScript
- **BullMQ** for persistent job scheduling (backed by Redis)
- **PostgreSQL** for storing email records and state
- **Ethereal Email** for SMTP testing
- **Redis** for job queue and rate limiting counters

### How Scheduling Works
1. API receives email scheduling request
2. Email data stored in PostgreSQL with status `scheduled`
3. BullMQ delayed job created with exact send time
4. Worker processes jobs respecting concurrency and rate limits
5. Email sent via Ethereal SMTP
6. Status updated to `sent` or `failed` in database

### Persistence on Restart
- All scheduled jobs stored in Redis (BullMQ persistence)
- Email metadata stored in PostgreSQL
- On restart, BullMQ automatically recovers pending jobs
- No jobs are lost or duplicated (idempotency via job IDs)

### Rate Limiting & Concurrency

#### Worker Concurrency
- Configurable via `WORKER_CONCURRENCY` (default: 5)
- Multiple jobs processed in parallel safely

#### Delay Between Emails
- Minimum 2 seconds between individual sends
- Implemented using BullMQ limiter options

#### Emails Per Hour Rate Limiting
- Configurable via `MAX_EMAILS_PER_HOUR_PER_SENDER` (default: 200)
- Redis-backed counters keyed by `hour_window:sender_email`
- When limit reached, jobs delayed to next hour window
- Safe across multiple workers/instances

## Prerequisites

- Node.js 18+
- Docker & Docker Compose (for Redis & PostgreSQL)
- npm or yarn

## Setup Instructions

### 1. Clone Repository
```bash
git clone <your-repo-url>
cd reachinbox-scheduler
```

### 2. Start Infrastructure
```bash
docker-compose up -d
```

### 3. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your Google OAuth credentials
npm run migrate
npm run dev
```

### 4. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
# Edit .env with backend API URL
npm run dev
```

### 5. Ethereal Email Setup
- Visit https://ethereal.email/
- Create a test account
- Copy credentials to backend `.env`:
  - `SMTP_HOST`
  - `SMTP_PORT`
  - `SMTP_USER`
  - `SMTP_PASS`

### 6. Google OAuth Setup
- Go to Google Cloud Console
- Create OAuth 2.0 credentials
- Add authorized redirect URI: `http://localhost:5173/auth/callback`
- Copy Client ID and Secret to frontend and backend `.env`

## Running the Application

### Development Mode
```bash
# Terminal 1 - Infrastructure
docker-compose up

# Terminal 2 - Backend
cd backend
npm run dev

# Terminal 3 - Frontend
cd frontend
npm run dev
```

### Access
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000
- Redis: localhost:6379
- PostgreSQL: localhost:5432

## Features Implemented

### Backend Features
✅ Email scheduling API with BullMQ delayed jobs
✅ PostgreSQL persistence for email records
✅ Worker concurrency (configurable)
✅ Minimum delay between sends (2 seconds)
✅ Per-sender hourly rate limiting (Redis-backed)
✅ Restart persistence (no job loss)
✅ Idempotency (no duplicate sends)
✅ Multiple sender support
✅ Ethereal SMTP integration
✅ CSV lead parsing

### Frontend Features
✅ Google OAuth login
✅ User profile display (name, email, avatar)
✅ Logout functionality
✅ Compose new email modal
✅ CSV file upload & parsing
✅ Scheduled emails table with real-time status
✅ Sent emails table with timestamps
✅ Loading states
✅ Empty states
✅ Error handling with toasts
✅ Responsive design matching Figma
✅ TypeScript throughout
✅ Reusable components

## API Endpoints

### Authentication
- `POST /api/auth/google` - Google OAuth login
- `POST /api/auth/logout` - Logout

### Emails
- `POST /api/emails/schedule` - Schedule emails
- `GET /api/emails/scheduled` - Get scheduled emails
- `GET /api/emails/sent` - Get sent emails

## Environment Variables

### Backend (.env)
```
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/reachinbox
REDIS_URL=redis://localhost:6379
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=your-ethereal-user
SMTP_PASS=your-ethereal-pass
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
JWT_SECRET=your-jwt-secret
WORKER_CONCURRENCY=5
MIN_DELAY_BETWEEN_EMAILS=2000
MAX_EMAILS_PER_HOUR_PER_SENDER=200
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:3000
VITE_GOOGLE_CLIENT_ID=your-google-client-id
```

## Testing Restart Scenario

1. Schedule emails for future times via dashboard
2. Stop backend server (Ctrl+C)
3. Wait a moment
4. Restart backend server
5. Observe that scheduled emails still send at correct times
6. Check database - no duplicates

## Rate Limiting Behavior Under Load

When 1000+ emails scheduled for same time:
1. Jobs queued in BullMQ with proper delays
2. Worker processes with configured concurrency
3. Redis counters track emails sent per hour per sender
4. When hourly limit reached, remaining jobs delayed to next hour
5. Order preserved as much as possible
6. No jobs dropped or permanently failed

## Assumptions & Trade-offs

1. **Rate limiting per sender**: Chose per-sender limits for multi-tenant support
2. **Redis counters**: Used Redis for distributed rate limiting (safe across instances)
3. **2-second delay**: Conservative delay to mimic real SMTP throttling
4. **BullMQ limiter**: Used built-in limiter for simplicity and reliability
5. **PostgreSQL**: Chose over MySQL for better JSON support and features
6. **Monorepo structure**: Kept backend/frontend separate for clarity

## Demo Video

[Link to demo video - max 5 minutes]

Demonstrates:
- Creating scheduled emails from dashboard
- Viewing scheduled and sent emails
- Server restart scenario (persistence)
- Rate limiting behavior

## Tech Stack

### Backend
- TypeScript
- Express.js
- BullMQ
- Redis
- PostgreSQL
- Prisma ORM
- Nodemailer
- Passport.js (Google OAuth)

### Frontend
- React.js
- TypeScript
- Vite
- Tailwind CSS
- React Query
- Axios
- React Router
- React Toastify

## License

MIT
