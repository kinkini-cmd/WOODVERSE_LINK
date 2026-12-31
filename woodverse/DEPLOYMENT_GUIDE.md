# WoodVerse Deployment Guide

## Prerequisites
- GitHub repo with this codebase
- Accounts on the platforms you choose below

---

## Option 1: Railway + Supabase (Recommended)

### 1. Database: Supabase PostgreSQL

1. Go to https://supabase.com → Sign up
2. New project → Name: `woodverse-db`
3. Go to **Settings → Database → Connection string**
4. Use the **Supabase pooler** URL (port 5432 or 6543) for IPv4 connectivity from Railway:
   ```
   postgresql://postgres.your-project-ref:YOUR_PASSWORD@aws-0-<region>.pooler.supabase.com:5432/postgres
   ```
   Common regions: `ap-southeast-1`, `ap-southeast-2`, `us-east-1`, `eu-west-1`. Find yours in the dashboard under Settings → Database → Connection Pooling.
5. Save this as `DATABASE_URL`
6. Set `DB_SSL=true`

Note: The direct connection (`db.xxx.supabase.co:5432`) is often IPv6-only and may not be reachable from Railway. Always prefer the pooler URL.

### 2. Backend API: Railway

1. Push your code to GitHub
2. Go to https://railway.app → New Project → Deploy from GitHub
3. Select your repo, root dir: `woodverse/backend/api`
4. Railway auto-detects Node.js
5. Add environment variables:
   - `DATABASE_URL` = your Supabase connection string
   - `JWT_SECRET` = random 32+ character string
   - `AI_SERVICE_URL` = your AI service URL (set after step 3)
   - `WEB_ORIGIN` = your frontend URL
   - `NODE_ENV` = `production`
   - `COOKIE_SAMESITE` = `none` (the frontend and API are on different sites)
   - `DB_SSL` = `true`
   - `AI_SERVICE_API_KEY` = random string
6. Railway gives you a public URL like `https://woodverse-api.up.railway.app`

### 3. AI Service: Railway

1. New Project → Deploy from GitHub (same repo)
2. Root dir: `woodverse/backend/ai-service`
3. Add environment variables:
   - `AI_SERVICE_API_KEY` = same value as API service
   - `DATABASE_URL` and `DB_SSL` = same values as API service
4. Railway gives you a public URL like `https://woodverse-ai.up.railway.app`
5. Go back to API service settings and update `AI_SERVICE_URL` to this URL

### 4. Frontend: Vercel

1. Go to https://vercel.com → New Project
2. Import your GitHub repo
3. Root directory: `woodverse/frontend`
4. Framework: Vite (auto-detected)
5. Add environment variable:
   - `VITE_API_URL` = your Railway API URL
6. Deploy → Vercel gives you `https://your-project.vercel.app`
7. Go back to Railway API and update `WEB_ORIGIN` to this Vercel URL

---

## Option 2: Fly.io + Supabase

### 1. Database: Supabase
(Same as Option 1)

### 2. Backend API

```bash
cd woodverse/backend/api
fly launch --name woodverse-api --no-deploy
fly secrets set DATABASE_URL="postgresql://..." JWT_SECRET="..." AI_SERVICE_URL="..." WEB_ORIGIN="..." NODE_ENV=production COOKIE_SAMESITE=none DB_SSL=true AI_SERVICE_API_KEY="..."
fly deploy
```

### 3. AI Service

```bash
cd woodverse/backend/ai-service
fly launch --name woodverse-ai --no-deploy
fly secrets set AI_SERVICE_API_KEY="..." DATABASE_URL="postgresql://..." DB_SSL=true
fly deploy
```

### 4. Frontend: Vercel
(Same as Option 1)

---

## Environment Variables Summary

| Variable | Where | Description |
|----------|-------|-------------|
| `DATABASE_URL` | API + AI | PostgreSQL connection string |
| `JWT_SECRET` | API | Random secret for JWT signing |
| `AI_SERVICE_API_KEY` | API + AI | Shared secret for AI service auth |
| `AI_SERVICE_URL` | API | Public URL of AI service |
| `WEB_ORIGIN` | API | Frontend URL (comma-separated if multiple) |
| `COOKIE_SAMESITE` | API | `none` when the frontend and API are on different sites |
| `DB_SSL_CA_FILE` / `DB_SSL_CA` | API | Database CA certificate, so the server's identity is checked |
| `DB_SSL` | API + AI | `true` for managed DBs (Supabase, Render, etc) |
| `VITE_API_URL` | Frontend | Public URL of API service |

---

## Verify Deployment

```bash
# API health
curl https://your-api-url/api/health

# AI health
curl https://your-ai-url/health

# Test login (requires user in DB)
curl -X POST https://your-api-url/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}'
```

---

## Database Notes

- The API applies new migrations when it starts, and stops in production if one fails
- Create your admin account with `npm run create-admin` (see `database/README.md`)
- Uploaded files are stored on the server's own disk, which most hosts clear on every deploy
- Some browsers block cookies between different sites even with `COOKIE_SAMESITE=none`. Putting both on one domain, such as `www.example.com` and `api.example.com`, avoids this
- For Supabase, the connection string from Settings → Database includes SSL by default
- Set `DB_SSL_CA_FILE` or `DB_SSL_CA` so the database certificate is checked

---

## Security Checklist Before Production

- [ ] `JWT_SECRET` is a strong random string (32+ chars)
- [ ] `AI_SERVICE_API_KEY` is set and not the default
- [ ] `DATABASE_URL` uses SSL (Supabase/Render do this automatically)
- [ ] `WEB_ORIGIN` is your actual frontend domain
- [ ] Leaked credentials revoked (Vercel OIDC token, old DB passwords)
- [ ] CORS only allows your frontend origin
