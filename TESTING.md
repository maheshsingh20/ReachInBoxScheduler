# Testing Guide

## Manual Testing Checklist

### 1. Authentication Flow
- [ ] Login page displays correctly
- [ ] Google OAuth button works
- [ ] Redirects to Google login
- [ ] After auth, redirects back to dashboard
- [ ] User info displays in header (name, email, avatar)
- [ ] Logout button works
- [ ] After logout, redirects to login page

### 2. Compose Email
- [ ] "Compose New Email" button opens modal
- [ ] All form fields are present
- [ ] CSV upload button works
- [ ] CSV parsing detects emails correctly
- [ ] Shows count of detected emails
- [ ] Form validation works (required fields)
- [ ] Can set future start time
- [ ] Can set delay between emails
- [ ] Submit button shows loading state
- [ ] Success toast appears after scheduling
- [ ] Modal closes after success

### 3. Scheduled Emails
- [ ] Tab shows scheduled emails
- [ ] Table displays all columns correctly
- [ ] Emails appear immediately after scheduling
- [ ] Status shows "SCHEDULED"
- [ ] Scheduled times are correct
- [ ] Auto-refreshes every 5 seconds
- [ ] Empty state shows when no emails
- [ ] Loading state shows while fetching

### 4. Sent Emails
- [ ] Tab shows sent emails
- [ ] Table displays all columns correctly
- [ ] Emails move from scheduled to sent
- [ ] Status shows "SENT" or "FAILED"
- [ ] Sent timestamp is correct
- [ ] Green checkmark for SENT
- [ ] Red X for FAILED
- [ ] Empty state shows when no emails
- [ ] Loading state shows while fetching

### 5. Email Sending
- [ ] Emails send at scheduled time
- [ ] Delay between emails is respected
- [ ] Backend logs show email sending
- [ ] Ethereal preview URLs appear in logs
- [ ] Can view sent emails on Ethereal
- [ ] Status updates in database
- [ ] Frontend reflects status changes

### 6. Restart Persistence
- [ ] Schedule emails for future time
- [ ] Stop backend server
- [ ] Wait a moment
- [ ] Restart backend server
- [ ] Scheduled emails still in database
- [ ] Jobs still in Redis queue
- [ ] Emails send at correct time after restart
- [ ] No duplicate sends
- [ ] No jobs lost

### 7. Rate Limiting
- [ ] Worker processes with configured concurrency
- [ ] Minimum delay between sends is enforced
- [ ] Redis counters track emails per hour
- [ ] When limit reached, jobs are delayed
- [ ] Jobs don't fail permanently
- [ ] Rate limit resets after hour window

### 8. Error Handling
- [ ] Invalid CSV shows error toast
- [ ] Network errors show error toast
- [ ] Failed email sends update status to FAILED
- [ ] Error messages are user-friendly
- [ ] App doesn't crash on errors

## API Testing with Postman/cURL

### 1. Health Check
```bash
curl http://localhost:3000/health
```

Expected: `{"status":"ok","timestamp":"..."}`

### 2. Schedule Emails (requires auth token)
```bash
curl -X POST http://localhost:3000/api/emails/schedule \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "senderEmail": "test@example.com",
    "subject": "Test Email",
    "body": "<h1>Hello</h1><p>This is a test</p>",
    "recipients": ["recipient1@example.com", "recipient2@example.com"],
    "startTime": "2024-12-25T10:00:00Z",
    "delayBetweenEmails": 5000
  }'
```

### 3. Get Scheduled Emails
```bash
curl http://localhost:3000/api/emails/scheduled \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 4. Get Sent Emails
```bash
curl http://localhost:3000/api/emails/sent \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Load Testing

### Test 1: Schedule 100 Emails
1. Create CSV with 100 email addresses
2. Upload and schedule
3. Verify all 100 appear in scheduled list
4. Watch worker process them
5. Verify rate limiting kicks in
6. Check all emails eventually send

### Test 2: Multiple Senders
1. Schedule 50 emails from sender1@example.com
2. Schedule 50 emails from sender2@example.com
3. Verify rate limiting is per-sender
4. Both senders can send up to their limit

### Test 3: Concurrent Scheduling
1. Open multiple browser tabs
2. Schedule emails from each tab simultaneously
3. Verify no race conditions
4. All emails scheduled correctly
5. No duplicate job IDs

## Database Verification

### Check Scheduled Emails
```sql
SELECT * FROM "Email" WHERE status = 'SCHEDULED' ORDER BY "scheduledTime";
```

### Check Sent Emails
```sql
SELECT * FROM "Email" WHERE status = 'SENT' ORDER BY "sentAt" DESC;
```

### Check Failed Emails
```sql
SELECT * FROM "Email" WHERE status = 'FAILED';
```

### Verify No Duplicates
```sql
SELECT "jobId", COUNT(*) FROM "Email" GROUP BY "jobId" HAVING COUNT(*) > 1;
```

## Redis Verification

### Check Queue Jobs
```bash
redis-cli
> KEYS bull:email-queue:*
> HGETALL bull:email-queue:1
```

### Check Rate Limit Counters
```bash
redis-cli
> KEYS rate_limit:*
> GET rate_limit:2024-0-25-10:test@example.com
```

## Performance Benchmarks

### Expected Performance
- Schedule 100 emails: < 5 seconds
- CSV parsing (1000 rows): < 2 seconds
- API response time: < 200ms
- Worker throughput: ~30 emails/minute (with 2s delay)
- Memory usage: < 200MB (backend)
- CPU usage: < 10% (idle), < 50% (processing)

## Common Issues & Solutions

### Issue: Emails not sending
**Solution:**
- Check Ethereal credentials in .env
- Verify Redis is running
- Check worker logs for errors
- Ensure scheduled time is in future

### Issue: Rate limit not working
**Solution:**
- Verify Redis connection
- Check rate limit counters in Redis
- Ensure MAX_EMAILS_PER_HOUR_PER_SENDER is set
- Check worker logs

### Issue: Jobs lost after restart
**Solution:**
- Verify Redis persistence is enabled
- Check Redis data directory
- Ensure BullMQ connection is correct
- Check database for email records

### Issue: Duplicate emails
**Solution:**
- Verify jobId is unique (uses email.id)
- Check BullMQ job options
- Ensure idempotency in worker
- Check database for duplicate records
