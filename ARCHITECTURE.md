# Architecture Documentation

## System Overview

The ReachInbox Email Scheduler is a production-grade distributed system for scheduling and sending emails at scale. It uses a queue-based architecture with persistent storage to ensure reliability and fault tolerance.

## High-Level Architecture

```
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│   React     │────────▶│  Express.js │────────▶│ PostgreSQL  │
│  Frontend   │  HTTP   │   Backend   │  SQL    │  Database   │
└─────────────┘         └─────────────┘         └─────────────┘
                              │                         │
                              │                         │
                              ▼                         │
                        ┌─────────────┐                 │
                        │    Redis    │                 │
                        │   (Queue)   │                 │
                        └─────────────┘                 │
                              │                         │
                              │                         │
                              ▼                         │
                        ┌─────────────┐                 │
                        │   BullMQ    │                 │
                        │   Worker    │◀────────────────┘
                        └─────────────┘
                              │
                              ▼
                        ┌─────────────┐
                        │  Ethereal   │
                        │    SMTP     │
                        └─────────────┘
```

## Component Details

### 1. Frontend (React + TypeScript)

**Technology Stack:**
- React 18 with TypeScript
- Vite for build tooling
- Tailwind CSS for styling
- React Query for data fetching
- React Router for navigation
- Axios for HTTP requests

**Key Features:**
- Google OAuth authentication
- Real-time email status updates
- CSV file upload and parsing
- Responsive dashboard UI
- Toast notifications

**File Structure:**
```
frontend/src/
├── components/
│   ├── Header.tsx           # User profile header
│   ├── ComposeModal.tsx     # Email composition form
│   ├── ScheduledEmails.tsx  # Scheduled emails table
│   └── SentEmails.tsx       # Sent emails table
├── pages/
│   ├── LoginPage.tsx        # Google OAuth login
│   ├── AuthCallback.tsx     # OAuth callback handler
│   └── Dashboard.tsx        # Main dashboard
├── hooks/
│   └── useAuth.ts           # Authentication hook
├── lib/
│   └── api.ts               # API client
└── main.tsx                 # App entry point
```

### 2. Backend (Express.js + TypeScript)

**Technology Stack:**
- Express.js for HTTP server
- TypeScript for type safety
- Prisma ORM for database
- BullMQ for job queue
- Passport.js for OAuth
- Nodemailer for SMTP

**Key Features:**
- RESTful API endpoints
- JWT authentication
- Job scheduling with BullMQ
- Rate limiting with Redis
- Email sending with retry logic
- Database persistence

**File Structure:**
```
backend/src/
├── config/
│   └── index.ts             # Configuration
├── lib/
│   ├── prisma.ts            # Database client
│   ├── redis.ts             # Redis client
│   └── email.ts             # Email sender
├── queue/
│   ├── emailQueue.ts        # BullMQ queue
│   └── emailWorker.ts       # Job processor
├── routes/
│   ├── auth.ts              # Auth endpoints
│   └── emails.ts            # Email endpoints
├── middleware/
│   └── auth.ts              # JWT middleware
└── index.ts                 # Server entry point
```

### 3. Database (PostgreSQL)

**Schema:**

```prisma
model User {
  id        String   @id @default(uuid())
  email     String   @unique
  name      String?
  avatar    String?
  googleId  String   @unique
  emails    Email[]
}

model Email {
  id              String      @id @default(uuid())
  userId          String
  senderEmail     String
  recipientEmail  String
  subject         String
  body            String
  scheduledTime   DateTime
  sentAt          DateTime?
  status          EmailStatus
  errorMessage    String?
  jobId           String      @unique
}

enum EmailStatus {
  SCHEDULED
  SENDING
  SENT
  FAILED
}
```

**Indexes:**
- `userId + status` for filtering user emails
- `scheduledTime` for time-based queries
- `senderEmail` for rate limiting queries

### 4. Queue System (BullMQ + Redis)

**BullMQ Configuration:**
```typescript
{
  concurrency: 5,              // Process 5 jobs in parallel
  limiter: {
    max: 1,                    // 1 job per duration
    duration: 2000,            // 2 seconds (min delay)
  },
  attempts: 3,                 // Retry failed jobs 3 times
  backoff: {
    type: 'exponential',
    delay: 5000,               // Start with 5s delay
  },
}
```

**Job Data Structure:**
```typescript
interface EmailJobData {
  emailId: string;
  senderEmail: string;
  recipientEmail: string;
  subject: string;
  body: string;
}
```

**Job Lifecycle:**
1. Job created with delay (scheduled time - now)
2. Job waits in Redis until delay expires
3. Worker picks up job
4. Rate limit check (Redis counter)
5. If within limit: send email, update DB
6. If over limit: delay job to next hour
7. On success: mark as SENT
8. On failure: retry with backoff

### 5. Rate Limiting System

**Implementation:**

```typescript
// Redis key format
const key = `rate_limit:${year}-${month}-${day}-${hour}:${senderEmail}`;

// Increment counter
const count = await redis.incr(key);

// Set expiry on first increment
if (count === 1) {
  await redis.expire(key, 3600); // 1 hour
}

// Check limit
if (count > MAX_EMAILS_PER_HOUR_PER_SENDER) {
  // Delay job to next hour
  await job.moveToDelayed(Date.now() + 3600000);
}
```

**Features:**
- Per-sender rate limiting
- Hourly time windows
- Redis-backed counters
- Distributed-safe (works across multiple workers)
- Automatic expiry after 1 hour

### 6. Email Sending (Nodemailer + Ethereal)

**Configuration:**
```typescript
const transporter = nodemailer.createTransport({
  host: 'smtp.ethereal.email',
  port: 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});
```

**Sending Flow:**
1. Worker receives job
2. Update email status to SENDING
3. Create SMTP connection
4. Send email via Ethereal
5. Get preview URL
6. Update status to SENT
7. Log preview URL
8. On error: update status to FAILED

## Data Flow

### Scheduling Flow

```
1. User fills compose form
   ↓
2. Frontend uploads CSV, parses emails
   ↓
3. User clicks "Schedule"
   ↓
4. Frontend sends POST /api/emails/schedule
   ↓
5. Backend validates request
   ↓
6. For each recipient:
   a. Create Email record in PostgreSQL
   b. Calculate delay (scheduledTime - now)
   c. Add job to BullMQ with delay
   d. Update Email with jobId
   ↓
7. Return success response
   ↓
8. Frontend shows success toast
   ↓
9. Frontend refetches scheduled emails
```

### Sending Flow

```
1. Job delay expires
   ↓
2. BullMQ makes job available
   ↓
3. Worker picks up job (respecting concurrency)
   ↓
4. Check rate limit (Redis counter)
   ↓
5. If over limit:
   a. Delay job to next hour
   b. Throw error (job will retry)
   ↓
6. If within limit:
   a. Update status to SENDING
   b. Send email via SMTP
   c. Update status to SENT
   d. Record sentAt timestamp
   ↓
7. Frontend auto-refreshes
   ↓
8. Email moves from Scheduled to Sent tab
```

### Restart Flow

```
1. Server stops (Ctrl+C or crash)
   ↓
2. BullMQ jobs remain in Redis
   ↓
3. Email records remain in PostgreSQL
   ↓
4. Server restarts
   ↓
5. Worker reconnects to Redis
   ↓
6. BullMQ recovers pending jobs
   ↓
7. Jobs continue processing
   ↓
8. No jobs lost, no duplicates
```

## Scalability Considerations

### Horizontal Scaling

**Multiple Workers:**
- Run multiple worker processes
- BullMQ handles job distribution
- Redis ensures no duplicate processing
- Rate limiting works across all workers

**Multiple API Servers:**
- Run multiple Express instances
- Use load balancer (nginx, ALB)
- Stateless design (JWT auth)
- Shared Redis and PostgreSQL

### Vertical Scaling

**Worker Concurrency:**
- Increase `WORKER_CONCURRENCY` env var
- More jobs processed in parallel
- Limited by CPU and network

**Database:**
- Add read replicas for queries
- Use connection pooling
- Optimize indexes

**Redis:**
- Use Redis Cluster for high availability
- Enable persistence (AOF + RDB)
- Monitor memory usage

## Reliability Features

### 1. Persistence
- All jobs stored in Redis (persistent)
- Email metadata in PostgreSQL
- Survives server restarts
- No data loss

### 2. Idempotency
- Job ID = Email ID (UUID)
- Prevents duplicate sends
- Safe to retry jobs
- Database constraints enforce uniqueness

### 3. Retry Logic
- Failed jobs retry 3 times
- Exponential backoff (5s, 10s, 20s)
- Error messages stored in database
- Manual retry possible

### 4. Monitoring
- Worker logs all events
- Job completion/failure tracked
- Rate limit counters visible in Redis
- Database queries for analytics

### 5. Error Handling
- Try-catch in all async code
- Graceful error messages
- Status updates on failure
- No silent failures

## Security Considerations

### Authentication
- Google OAuth 2.0
- JWT tokens (7-day expiry)
- Secure token storage (localStorage)
- Token validation on every request

### Authorization
- User can only see their own emails
- Database queries filtered by userId
- No cross-user data leakage

### Input Validation
- Zod schema validation
- Email format validation
- CSV parsing with error handling
- SQL injection prevention (Prisma)

### SMTP Security
- TLS encryption (port 587)
- Credentials in environment variables
- No hardcoded secrets
- Ethereal for testing (not production)

## Performance Optimization

### Frontend
- React Query caching
- Auto-refresh every 5 seconds (not 1s)
- Lazy loading components
- Optimized bundle size

### Backend
- Database connection pooling
- Indexed queries
- Efficient Redis operations
- Minimal data transfer

### Queue
- Batch job creation possible
- Efficient Redis data structures
- Job cleanup (remove old jobs)
- Memory-efficient job data

## Monitoring & Observability

### Logs
- Structured logging
- Worker events logged
- Email send events logged
- Error stack traces

### Metrics (Future)
- Jobs processed per minute
- Success/failure rate
- Average processing time
- Queue depth
- Rate limit hits

### Alerts (Future)
- Worker down
- Queue backing up
- High failure rate
- Rate limit exceeded

## Future Enhancements

1. **Email Templates**
   - Handlebars/Mustache templates
   - Variable substitution
   - Template library

2. **Webhooks**
   - Notify on email sent
   - Notify on failure
   - Custom webhook URLs

3. **Analytics Dashboard**
   - Send rate graphs
   - Success/failure charts
   - Sender statistics

4. **Advanced Scheduling**
   - Recurring campaigns
   - Time zone support
   - Smart send times

5. **Email Tracking**
   - Open tracking
   - Click tracking
   - Bounce handling

6. **Multi-tenancy**
   - Organization support
   - Team collaboration
   - Role-based access

7. **Production SMTP**
   - SendGrid integration
   - AWS SES integration
   - Multiple provider support
