/**
 * /lib/ai-engine.js
 * Vercel-side AI — ONLY handles live features
 * Notes/questions/flashcards are DB reads — no AI needed
 *
 * Switch ACTIVE_MODEL to MODEL_FREE in November 2025
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import { P }    from "@/lib/prompts";
import prisma   from "@/lib/prisma";

const MODEL_PREMIUM = "gemini-2.5-flash";       // primary  — confirmed working free-tier
const MODEL_FREE    = "gemini-2.5-flash-lite";  // fallback 1 (separate quota)
const MODEL_BACKUP  = "gemini-3-flash";         // fallback 2 (separate quota, if available)

const ACTIVE_MODEL  = MODEL_PREMIUM;
// Tutor tries these in order — if one fails, the next has its own quota.
// gemini-2.0-flash is RETIRED from the free tier (returns limit:0) — never use it.
const MODEL_CHAIN   = [MODEL_PREMIUM, MODEL_FREE, MODEL_BACKUP];

const RETRY_DELAY = 4000;
const MAX_RETRY   = 3;

const genAI = new GoogleGenerativeAI(
  process.env.GEMINI_API_KEY || ""
);

// Returns true for errors where the next model in the chain should be tried.
function shouldTryNextModel(err) {
  const msg = String(err?.message || "").toLowerCase();
  return (
    msg.includes("429")            || // rate limit
    msg.includes("quota")          || // daily quota
    msg.includes("rate")           || // RATE_LIMIT_EXCEEDED
    msg.includes("not found")      || // model ID doesn't exist in this region/tier
    msg.includes("404")            || // same, as HTTP status
    msg.includes("invalid_argument") || // bad model name rejected by API
    msg.includes("unavailable")       // transient backend outage
  );
}

// ─── SAFE AI CALL ─────────────────────────────
async function call(prompt, maxTokens = 800) {
  let lastErr;
  for (const modelName of MODEL_CHAIN) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: { maxOutputTokens: maxTokens, temperature: 0.7 },
      });
      const res = await model.generateContent(prompt);
      return res.response.text();
    } catch (err) {
      lastErr = err;
      if (shouldTryNextModel(err)) {
        console.warn(`ai-engine: ${modelName} failed (${err.message?.slice(0, 80)}), trying next`);
        continue;
      }
      throw err;
    }
  }
  throw lastErr || new Error("All models unavailable");
}

function parseJSON(raw) {
  try {
    return JSON.parse(raw.replace(/```json|```/g, "").trim());
  } catch {
    const m = raw.match(/[\[{][\s\S]*[\]}]/);
    if (m) return JSON.parse(m[0]);
    throw new Error("Could not parse AI response as JSON");
  }
}

// ─── TUTOR STREAM ─────────────────────────────
// Always fast — under 10s — safe for Vercel free
export async function streamTutor(question, subject, history = [], imageBase64 = null, imageMime = "image/jpeg") {
  const parts = [];
  if (imageBase64) {
    parts.push({ inlineData: { data: imageBase64, mimeType: imageMime } });
  }
  parts.push({ text: P.tutorUser(question, subject, history) });

  let lastErr;
  // Try each model in the chain — each free-tier model has its OWN daily quota,
  // so if gemini-3-flash is exhausted, flash-lite and 2.5-flash still work.
  for (const modelName of MODEL_CHAIN) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: P.tutorSystem(),
        generationConfig: { maxOutputTokens: 1500, temperature: 0.8 },
      });
      const result = await model.generateContentStream(parts);
      return result.stream;
    } catch (err) {
      lastErr = err;
      if (shouldTryNextModel(err)) {
        console.warn(`ai-engine/streamTutor: ${modelName} failed (${err.message?.slice(0, 80)}), trying next`);
        continue;
      }
      throw err;
    }
  }
  throw lastErr || new Error("All tutor models unavailable");
}

// ─── PERFORMANCE ANALYSIS ─────────────────────
// Called once after test submission
export async function analyzePerformance(userId) {
  const [attempts, progress] = await Promise.all([
    prisma.testAttempt.findMany({
      where:   { userId, status: "SUBMITTED" },
      orderBy: { submittedAt: "desc" },
      take:    10,
      include: { test: { select: { title: true, type: true } } },
    }),
    prisma.progress.findMany({
      where:   { userId },
      include: { chapter: { select: { name: true, subject: true } } },
    }),
  ]);

  const weak = progress
    .filter((p) => p.questionsTotal >= 5 && p.questionsRight / p.questionsTotal < 0.5)
    .map((p) => `${p.chapter.subject}: ${p.chapter.name}`);

  const history = attempts.map((a) => ({
    test:  a.test.title,
    score: a.score,
    total: a.totalMarks,
    date:  a.submittedAt,
  }));

  const now      = new Date();
  const neetDate = new Date(now.getFullYear() + (now.getMonth() >= 4 ? 1 : 0), 4, 5);
  const daysLeft = Math.ceil((neetDate - now) / 86400000);

  const raw    = await call(P.performance(history, weak, daysLeft), 1500);
  const result = parseJSON(raw);

  // Save analysis to the latest attempt
  if (attempts[0]) {
    await prisma.testAttempt.update({
      where: { id: attempts[0].id },
      data:  { analysis: JSON.stringify(result) },
    }).catch(() => {});
  }

  return result;
}

// ─── RANK PREDICTOR ───────────────────────────
export async function predictRank(userId) {
  const attempts = await prisma.testAttempt.findMany({
    where:   { userId, status: "SUBMITTED", test: { type: "FULL_MOCK" } },
    orderBy: { submittedAt: "desc" },
    take:    5,
  });

  if (!attempts.length) return null;

  const avgScore = Math.round(
    attempts.reduce((s, a) => s + (a.score || 0), 0) / attempts.length
  );

  const progress = await prisma.progress.findMany({
    where:   { userId },
    include: { chapter: { select: { subject: true } } },
  });

  const bySubject = {};
  for (const p of progress) {
    const s = p.chapter.subject;
    if (!bySubject[s]) bySubject[s] = { right: 0, total: 0 };
    bySubject[s].right += p.questionsRight;
    bySubject[s].total += p.questionsTotal;
  }

  const strong = Object.entries(bySubject)
    .filter(([, v]) => v.total > 0 && v.right / v.total >= 0.65)
    .map(([k]) => k).join(", ");

  const weak = Object.entries(bySubject)
    .filter(([, v]) => v.total > 0 && v.right / v.total < 0.5)
    .map(([k]) => k).join(", ");

  const raw = await call(P.rankPredict(avgScore, attempts.length, strong, weak), 500);
  return parseJSON(raw);
}

// ─── MNEMONIC (fast, cheap, no cache needed) ──
export async function getMnemonic(topic, items) {
  const raw = await call(P.mnemonic(topic, items), 300);
  return parseJSON(raw);
}

// ─── DB KEEPALIVE ─────────────────────────────
// Call in root layout.js to prevent Neon cold start
export async function keepAlive() {
  try { await prisma.$queryRaw`SELECT 1`; } catch (_) {}
}
