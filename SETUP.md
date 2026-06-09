# NEURA NEET — Complete Setup Guide
# Do these steps IN ORDER

## ── STEP 1: Project Setup ────────────────────────────

# Clone / create project
git init
npm install

# Install laptop-only deps (for generate script)
npm install pdf-parse node-fetch --save-dev

## ── STEP 2: Environment Variables ───────────────────

# Copy .env.example → .env and fill in:
# 1. DATABASE_URL  → Neon pooled connection string
#    Go to Neon → your project → Connection Details
#    Pick "Pooled connection" and APPEND: ?pgbouncer=true&connection_limit=1
#
# 2. NEXTAUTH_SECRET → run: openssl rand -base64 32
#
# 3. GEMINI_API_KEY → your Gemini API key
#
# 4. GEN_SECRET → any strong random string (min 32 chars)
#    Example: neet_gen_xK9mP2vQr8sL5wN3jT7uA4cE6yH1oI0

## ── STEP 3: Database Setup ───────────────────────────

npx prisma db push
# This creates all tables in Neon

## ── STEP 4: Deploy to Vercel ─────────────────────────

# Push to GitHub, connect to Vercel
# Add ALL .env variables to Vercel dashboard:
# Settings → Environment Variables → add each one

## ── STEP 5: Init Database ────────────────────────────

# After deploy, open in browser:
# https://your-app.vercel.app/api/init?secret=YOUR_GEN_SECRET
# This seeds all 86 chapters + creates super admin
# IMPORTANT: Only run once!

## ── STEP 6: Set Up UptimeRobot (keeps Neon alive) ────

# 1. Go to uptimerobot.com → Free account
# 2. Add New Monitor
# 3. Type: HTTP(s)
# 4. URL: https://your-app.vercel.app/api/health
# 5. Interval: 5 minutes
# 6. Save → Done ✅
# This pings every 5 min → Neon never sleeps → no cold starts

## ── STEP 7: Generate Content (laptop) ───────────────

# Edit scripts/generate.mjs — set:
# const GEMINI_KEY = "your-key-here"
# const VERCEL_URL = "https://your-app.vercel.app"
# const API_SECRET = "your-gen-secret"

# Check status first
node scripts/generate.mjs --status

# Start with high priority chapters (fastest wins)
node scripts/generate.mjs --priority 3

# Then fill everything
node scripts/generate.mjs

# For PYQ PDFs — put them in a folder and run:
node scripts/generate.mjs --pdfs ./pyq-papers

# If script crashes — just re-run, it skips completed tasks:
node scripts/generate.mjs

## ── STEP 8: Verify ───────────────────────────────────

# Check generation progress:
node scripts/generate.mjs --status

# Or hit the API:
# https://your-app.vercel.app/api/status?secret=YOUR_GEN_SECRET

## ── ARCHITECTURE SUMMARY ─────────────────────────────

# YOUR LAPTOP (generator)        NEON DB              VERCEL (server)
# ─────────────────────          ────────────         ──────────────
# generate.mjs runs once    →    stores all      ←    students read
# calls Gemini API               content               from DB only
# posts to /api/save-content     notes                 tutor chat
# handles PDFs locally           flashcards            test engine
# never times out                questions             score tracking
#                                formulas
#                                mindmaps

## ── QUESTION COUNTS AFTER FULL GENERATION ───────────

# Biology:   38 chapters × 11 questions = ~418 unique questions
# Chemistry: 29 chapters × 12 questions = ~348 unique questions
# Physics:   19 chapters × 16 questions = ~304 unique questions
# Total:     ~1070 questions
# + PYQ papers add more on top

## ── COST SUMMARY ─────────────────────────────────────

# Vercel     → Free (serving only, no heavy functions)
# Neon       → Free (kept awake by UptimeRobot)
# Gemini     → Free tier after November (only tutor chat)
# UptimeRobot → Free (50 monitors allowed)
# Total: ₹0/month

## ── SWITCH MODEL IN NOVEMBER ─────────────────────────

# Open lib/ai-engine.js → line 15:
# Change: const ACTIVE_MODEL = MODEL_PREMIUM;
# To:     const ACTIVE_MODEL = MODEL_FREE;
# Commit + push → done

## ── FILE STRUCTURE ───────────────────────────────────

# app/
#   api/
#     health/route.js          ← UptimeRobot ping + Neon keepalive
#     init/route.js            ← seed chapters + create admin (run once)
#     save-content/route.js    ← receives content from laptop script
#     status/route.js          ← generation progress tracker
#     notes/[chapterId]/route.js
#     questions/[chapterId]/route.js
#     flashcards/[chapterId]/route.js
#     formulas/[chapterId]/route.js
#     mindmap/[chapterId]/route.js
#     test/
#       create/route.js        ← creates test with questions
#       submit/route.js        ← scores answers, saves mistakes
#     tutor/stream/route.js    ← AI tutor (only live AI on Vercel)
#     performance/route.js     ← analytics + rank prediction
# lib/
#   ai-engine.js               ← Gemini calls (tutor + analysis only)
#   prompts.js                 ← all prompts in one place
#   neet-chapters.js           ← complete 86-chapter syllabus
#   prisma.js                  ← prisma client
# prisma/
#   schema.prisma              ← complete DB schema
# scripts/
#   generate.mjs               ← master content generator (laptop only)
