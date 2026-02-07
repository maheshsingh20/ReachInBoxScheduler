# Quick Setup Guide

## Step 1: Install Dependencies

### Backend
```bash
cd backend
npm install
```

### Frontend
```bash
cd frontend
npm install
```

## Step 2: Setup Ethereal Email

1. Visit https://ethereal.email/
2. Click "Create Ethereal Account"
3. Copy the credentials shown
4. Update `backend/.env`:
   ```
   SMTP_HOST=smtp.ethereal.email
   SMTP_PORT=587
   SMTP_USER=<your-ethereal-username>
   SMTP_PASS=<your-ethereal-password>
   ```

## Step 3: Setup Google OAuth

1. Go to https://console.cloud.google.com/
2. Create a new project or select existing
3. Enable Google+ API
4. Go to "Credentials" → "Create Credentials" → "OAuth 2.0 Client ID"
5. Application type: "Web application"
6. Authorized redirect URIs:
   - `http://localhost:3000/api/auth/google/callback`
7. Copy Client ID and Client Secret
8. Update `backend/.env`:
   ```
   GOOGLE_CLIENT_ID=<your-client-id>
   GOOGLE_CLIENT_SECRET=<your-client-secret>
   ```
9. Update `frontend/.env`:
   ```
   VITE_GOOGLE_CLIENT_ID=<your-client-id>
   ```

## Step 4: Start Infrastructure

```bash
# From project root
docker-compose up -d
```

This starts PostgreSQL and Redis.

## Step 5: Setup Database

```bash
cd backend
npm run generate
npm run migrate
```

## Step 6: Start Backend

```bash
cd backend
npm run dev
```

Backend runs on http://localhost:3000

## Step 7: Start Frontend

```bash
cd frontend
npm run dev
```

Frontend runs on http://localhost:5173

## Step 8: Test the Application

1. Open http://localhost:5173
2. Click "Continue with Google"
3. Login with your Google account
4. You'll be redirected to the dashboard
5. Click "Compose New Email"
6. Fill in the form and upload a CSV with emails
7. Schedule emails
8. Watch them appear in "Scheduled Emails"
9. After sending, they'll move to "Sent Emails"

## Troubleshooting

### Redis Connection Error
- Make sure Docker is running
- Check if Redis container is up: `docker ps`
- Restart: `docker-compose restart redis`

### PostgreSQL Connection Error
- Check if Postgres container is up: `docker ps`
- Restart: `docker-compose restart postgres`

### Google OAuth Error
- Verify redirect URI matches exactly
- Check Client ID and Secret are correct
- Make sure Google+ API is enabled

### Emails Not Sending
- Check Ethereal credentials in backend/.env
- View worker logs in backend terminal
- Check Redis is running

## CSV Format

Your CSV should have an `email` column or emails in the first column:

```csv
email
john@example.com
jane@example.com
bob@example.com
```

Or:

```csv
john@example.com
jane@example.com
bob@example.com
```
