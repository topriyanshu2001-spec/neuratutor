# Neura — AI NEET Platform
## Complete Setup: Local → Live in ~20 minutes

---

## STEP 1 — Create Next.js Project (2 min)

```bash
npx create-next-app@14 neura-neet --app --no-typescript --no-eslint --tailwind --no-src-dir --import-alias "@/*"
cd neura-neet
```

Then REPLACE all generated files with files from this folder.

---

## STEP 2 — Install Dependencies (2 min)

```bash
npm install @google/generative-ai @prisma/client next-auth bcryptjs
npm install prisma --save-dev

# For the generation script (laptop only):
npm install pdf-parse node-fetch --save-dev
```

---

## STEP 3 — Set Up Neon Database (3 min)

1. Go to neon.tech → New Project → name it "neura-neet"
2. Click "Connection Details" → select **Pooled connection**
3. Copy the connection string — it looks like:
   `postgresql://user:pass@ep-xxx.pooler.us-east-2.aws.neon.tech/neondb`
4. **APPEND** to the end: `?pgbouncer=true&connection_limit=1`

---

## STEP 4 — Set Up Environment Variables (2 min)

Copy `.env.example` to `.env` and fill in:

```env
DATABASE_URL="postgresql://...?pgbouncer=true&connection_limit=1"
NEXTAUTH_SECRET="run: openssl rand -base64 32"
NEXTAUTH_URL="http://localhost:3000"
GEMINI_API_KEY="your-gemini-key"
GEN_SECRET="any-strong-random-string-min-32-chars"
SUPER_ADMIN_EMAIL="your@email.com"
SUPER_ADMIN_PASS="YourPassword@123"
```

---

## STEP 5 — Push Database Schema (1 min)

```bash
npx prisma db push
npx prisma generate
```

---

## STEP 6 — Test Locally First

```bash
npm run dev
```

Open http://localhost:3000 → should redirect to /login

Seed the database (run ONCE):
```
http://localhost:3000/api/init?secret=YOUR_GEN_SECRET
```

You should see: `{"ok":true,"chapters":86,"admin":true}`

---

## STEP 7 — Deploy to Vercel (5 min)

```bash
git init
git add .
git commit -m "initial commit"
# Push to GitHub, then connect to Vercel
```

In Vercel dashboard → Settings → Environment Variables, add ALL .env values.
Change `NEXTAUTH_URL` to your Vercel URL: `https://your-app.vercel.app`

After deploy, run init again on production:
```
https://your-app.vercel.app/api/init?secret=YOUR_GEN_SECRET
```

---

## STEP 8 — Set Up UptimeRobot (2 min) — CRITICAL

Without this, Neon DB sleeps and first request fails.

1. uptimerobot.com → Free account
2. Add New Monitor → HTTP(s)
3. URL: `https://your-app.vercel.app/api/health`
4. Interval: 5 minutes → Save

---

## STEP 9 — Generate Content (run overnight)

Edit `scripts/generate.mjs` — set these 3 values:
```js
const GEMINI_KEY = "your-gemini-key"
const VERCEL_URL = "https://your-app.vercel.app"
const API_SECRET = "your-gen-secret"
```

Then run:
```bash
# Check status first
node scripts/generate.mjs --status

# Start with high priority chapters (most asked in NEET)
node scripts/generate.mjs --priority 3

# Then fill everything
node scripts/generate.mjs

# Process your PYQ PDFs (put them in a folder)
node scripts/generate.mjs --pdfs ./pyq-papers

# If it crashes — just re-run, skips completed tasks
node scripts/generate.mjs
```

Takes ~50 minutes total. Run overnight.

---

## STEP 10 — Switch Model in November

In `lib/ai-engine.js` line 14:
```js
// Change from:
const ACTIVE_MODEL = MODEL_PREMIUM;
// To:
const ACTIVE_MODEL = MODEL_FREE;
```

Commit and push. Done.

---

## Login Credentials After Setup

| Role          | Email                   | Password        |
|---------------|-------------------------|-----------------|
| Super Admin   | (your SUPER_ADMIN_EMAIL) | (your SUPER_ADMIN_PASS) |
| Student       | Register at /register   | —               |

To make someone an institute admin, update their role in Neon SQL editor:
```sql
UPDATE "User" SET role = 'INSTITUTE_ADMIN' WHERE email = 'institute@email.com';
```

---

## Cost: ₹0/month

| Service     | Plan  | Limit                        |
|-------------|-------|------------------------------|
| Vercel      | Free  | 100GB bandwidth              |
| Neon        | Free  | 0.5GB storage                |
| Gemini      | Free  | 1500 calls/day after Nov     |
| UptimeRobot | Free  | 50 monitors                  |

---

## Route Map

| URL                   | Who sees it      |
|-----------------------|------------------|
| /login                | Everyone         |
| /register             | Everyone         |
| /dashboard            | Students         |
| /learn/notes          | Students         |
| /learn/flashcards     | Students         |
| /learn/mindmap        | Students         |
| /test                 | Students         |
| /tutor                | Students         |
| /performance          | Students         |
| /admin                | Admins           |
| /admin/students       | Admins           |
| /admin/tests          | Admins           |
| /admin/content        | Admins           |
