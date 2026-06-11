#!/usr/bin/env node
/**
 * NEET CONTENT GENERATOR — FREE TIER, MINIMAL CALLS
 * ==================================================
 * Cuts Gemini calls from ~17/chapter to ~7/chapter:
 *   1 call  → all 3 note levels (BEGINNER/STANDARD/ADVANCED)
 *   1 call  → 20 flashcards
 *   1 call  → mind map
 *   1 call  → formulas
 *   3 calls → questions (10 easy + 10 medium + 10 hard)
 *   = 7 calls/chapter × 86 = ~602 calls  →  fits in ONE day's 1,500 free budget
 *
 * Resilience:
 *   - 3-model fallback chain (each free model has its OWN daily quota)
 *   - 5s gap between calls (12 RPM, under 15 RPM limit)
 *   - DB checked first — done content skipped instantly (idempotent)
 *   - All models exhausted → clean stop, resume next day
 *
 * USAGE:
 *   node scripts/generate.mjs --priority 3   (high priority chapters first)
 *   node scripts/generate.mjs                (everything)
 *   node scripts/generate.mjs --status
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import { createHash }          from "crypto";
import fetch                   from "node-fetch";
import { ALL_CHAPTERS, STATS } from "../lib/neet-chapters.js";
import { P }                   from "../lib/prompts.js";

// ── CONFIG ────────────────────────────────────
const GEMINI_KEY = process.env.GEMINI_API_KEY || "AIzaSyAT_7IEmGNnf19MDfiPEix7W28ICIO9Qnw";
const VERCEL_URL = process.env.VERCEL_URL     || "https://neuratutor-ysst.vercel.app";
const API_SECRET = process.env.GEN_SECRET     || "neuratutor2024xK9mP2vQr8sL5wN3jT7uA4c";

// ── FREE TIER SETTINGS ────────────────────────
const MODEL_CHAIN = ["gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-1.5-flash"];
const CALL_DELAY  = 5000;   // 5s between calls = 12 RPM (under 15 limit)
const RPM_WAIT    = 65000;  // wait when RPM limit hit
const DAILY_MSG   =
  "\n🛑 ALL MODELS' DAILY QUOTA USED UP\n" +
  "   Stopped to save quota. Run again tomorrow — done content is skipped.\n";

// ── INIT ──────────────────────────────────────
const genAI = new GoogleGenerativeAI(GEMINI_KEY);
let requests = 0;
let lastCall = 0;

const argv    = process.argv.slice(2);
const getArg  = (f) => { const i = argv.indexOf(f); return i !== -1 ? argv[i+1] : null; };
const hasArg  = (f) => argv.includes(f);
const FILTER_SUBJECT  = getArg("--subject");
const FILTER_CHAPTER  = getArg("--chapter");
const FILTER_PRIORITY = getArg("--priority") ? parseInt(getArg("--priority")) : null;
const SHOW_STATUS     = hasArg("--status");

// ── HELPERS ───────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hashQ = (t) => createHash("sha256").update((t||"").toLowerCase().trim()).digest("hex").slice(0,32);

function parseJSON(raw) {
  if (!raw || typeof raw !== "string") throw new Error("Empty AI response");
  const c = raw.replace(/```json|```/g, "").trim();
  try { return JSON.parse(c); }
  catch {
    const m = c.match(/[\[{][\s\S]*[\]}]/);
    if (m) { try { return JSON.parse(m[0]); } catch {} }
    throw new Error("Bad JSON: " + c.slice(0, 80));
  }
}
function log(lvl, msg) {
  const i = { info:"ℹ️ ", ok:"✅", warn:"⚠️ ", err:"❌", step:"➤ " };
  console.log(`${i[lvl]||"  "}${msg}`);
}
const isDaily = (e) => { const m = String(e?.message||""); return m.includes("PerDay") || (m.includes("429") && m.includes("Day")); };
const isRPM   = (e) => { const m = String(e?.message||""); return m.includes("429") || m.includes("quota") || m.includes("RATE"); };

// ── AI CALL — model chain + throttle ──────────
async function callAI(prompt, maxTokens = 2000) {
  const gap = CALL_DELAY - (Date.now() - lastCall);
  if (gap > 0) await sleep(gap);
  lastCall = Date.now();
  requests++;

  let lastErr;
  for (let m = 0; m < MODEL_CHAIN.length; m++) {
    const name = MODEL_CHAIN[m];
    try {
      const model = genAI.getGenerativeModel({ model: name, generationConfig: { maxOutputTokens: maxTokens, temperature: 0.75 } });
      const res   = await model.generateContent(prompt);
      const text  = res.response.text();
      if (!text) throw new Error("Empty");
      return text;
    } catch (err) {
      lastErr = err;
      if (isDaily(err)) {
        if (m < MODEL_CHAIN.length - 1) { log("warn", `${name} daily quota gone → trying ${MODEL_CHAIN[m+1]}`); continue; }
        console.log(DAILY_MSG); console.log(`Calls this session: ${requests}`); process.exit(0);
      }
      if (isRPM(err)) {
        log("warn", `${name} RPM limit — waiting 65s...`);
        await sleep(RPM_WAIT); lastCall = Date.now(); requests++;
        try {
          const model = genAI.getGenerativeModel({ model: name, generationConfig: { maxOutputTokens: maxTokens, temperature: 0.75 } });
          const res   = await model.generateContent(prompt);
          const text  = res.response.text();
          if (text) return text;
        } catch (e2) { lastErr = e2; if (m < MODEL_CHAIN.length-1) continue; if (isDaily(e2)) { console.log(DAILY_MSG); process.exit(0); } }
      }
      if (m < MODEL_CHAIN.length - 1) continue;
      throw err;
    }
  }
  throw lastErr || new Error("All models failed");
}

// ── SAVE (to Vercel, free — no Gemini) ────────
async function save(type, chapterId, data) {
  const res = await fetch(`${VERCEL_URL}/api/save-content`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-gen-secret": API_SECRET },
    body: JSON.stringify({ type, chapterId, data }),
  });
  if (!res.ok) throw new Error(`Save ${res.status}: ${(await res.text()).slice(0,120)}`);
  return res.json();
}

async function getDone() {
  try {
    const res = await fetch(`${VERCEL_URL}/api/status`, { headers: { "x-gen-secret": API_SECRET } });
    if (!res.ok) return new Set();
    const { done } = await res.json();
    return new Set(done.map((d) => `${d.chapterId}__${d.type}`));
  } catch { return new Set(); }
}

// ── GENERATORS ────────────────────────────────

// 1 call → all 3 note levels
async function genNotes(ch, done) {
  const levels = ["BEGINNER", "STANDARD", "ADVANCED"];
  if (levels.every((l) => done.has(`${ch.id}__NOTES_${l}`))) { log("ok", "Notes (all 3) — skipped"); return; }

  log("step", "Notes (all 3 levels in 1 call)...");
  try {
    const raw = await callAI(P.notesAll(ch.subject, ch.name), 4000);
    const all = parseJSON(raw);
    for (const level of levels) {
      if (done.has(`${ch.id}__NOTES_${level}`)) continue;
      if (all[level]) { await save(`NOTES_${level}`, ch.id, all[level]); }
    }
    log("ok", "Notes saved (3 levels)");
  } catch (e) { log("err", `Notes failed: ${e.message.slice(0,90)}`); }
}

async function genFlashcards(ch, done) {
  if (done.has(`${ch.id}__FLASHCARDS`)) { log("ok", "Flashcards — skipped"); return; }
  log("step", "Flashcards...");
  try {
    const cards = parseJSON(await callAI(P.flashcards(ch.subject, ch.name), 1800));
    if (!Array.isArray(cards)) throw new Error("not array");
    await save("FLASHCARDS", ch.id, cards);
    log("ok", `Flashcards saved (${cards.length})`);
  } catch (e) { log("err", `Flashcards failed: ${e.message.slice(0,90)}`); }
}

async function genMindMap(ch, done) {
  if (done.has(`${ch.id}__MINDMAP`)) { log("ok", "Mind map — skipped"); return; }
  log("step", "Mind map...");
  try {
    const data = parseJSON(await callAI(P.mindmap(ch.subject, ch.name), 1500));
    await save("MINDMAP", ch.id, data);
    log("ok", "Mind map saved");
  } catch (e) { log("err", `Mind map failed: ${e.message.slice(0,90)}`); }
}

async function genFormulas(ch, done) {
  if (done.has(`${ch.id}__FORMULAS`)) { log("ok", "Formulas — skipped"); return; }
  log("step", "Formulas...");
  try {
    const data = parseJSON(await callAI(P.formulas(ch.subject, ch.name), 1800));
    await save("FORMULAS", ch.id, data);
    log("ok", "Formulas saved");
  } catch (e) { log("err", `Formulas failed: ${e.message.slice(0,90)}`); }
}

// 1 call per difficulty = 3 calls, 10 questions each
async function genQuestions(ch, done) {
  for (const diff of ["easy", "medium", "hard"]) {
    const key = `${ch.id}__QUESTIONS_${diff.toUpperCase()}`;
    if (done.has(key)) { log("ok", `Questions ${diff} — skipped`); continue; }

    log("step", `Questions ${diff} (10 in 1 call)...`);
    try {
      const batch = parseJSON(await callAI(P.questions(ch.subject, ch.name, diff, 1, ""), 3000));
      if (!Array.isArray(batch)) throw new Error("not array");
      const withHash = batch.map((q) => ({ ...q, questionHash: hashQ(q.question || "") }));
      await save(`QUESTIONS_${diff.toUpperCase()}`, ch.id, withHash);
      log("ok", `Questions ${diff} saved (${withHash.length})`);
    } catch (e) { log("err", `Questions ${diff} failed: ${e.message.slice(0,90)}`); }
  }
}

// ── STATUS ────────────────────────────────────
async function showStatus() {
  const done  = await getDone();
  const types = ["NOTES_BEGINNER","NOTES_STANDARD","NOTES_ADVANCED","FLASHCARDS","MINDMAP","FORMULAS","QUESTIONS_EASY","QUESTIONS_MEDIUM","QUESTIONS_HARD"];
  let gT=0, gD=0;
  for (const sub of ["Biology","Chemistry","Physics"]) {
    const chs = ALL_CHAPTERS.filter((c) => c.subject === sub);
    const tot = chs.length * types.length;
    const dn  = chs.reduce((s,c) => s + types.filter((t) => done.has(`${c.id}__${t}`)).length, 0);
    const pct = Math.round((dn/tot)*100);
    const bar = "█".repeat(Math.round(pct/5)) + "░".repeat(20-Math.round(pct/5));
    console.log(`${sub.padEnd(12)} [${bar}] ${pct}% (${dn}/${tot})`);
    gT+=tot; gD+=dn;
  }
  console.log(`\nOverall: ${gD}/${gT} (${Math.round(gD/gT*100)}%)`);
}

// ── MAIN ──────────────────────────────────────
async function main() {
  console.log("╔════════════════════════════════════════╗");
  console.log("║  NEET Generator — 7 calls/chapter      ║");
  console.log("║  Model chain • 5s • idempotent         ║");
  console.log("╚════════════════════════════════════════╝\n");

  if (SHOW_STATUS) { await showStatus(); return; }

  log("info", "Checking DB for done content...");
  const done = await getDone();
  log("info", `${done.size} tasks done — skipping those\n`);

  let chapters = [...ALL_CHAPTERS];
  if (FILTER_SUBJECT)  chapters = chapters.filter((c) => c.subject === FILTER_SUBJECT);
  if (FILTER_CHAPTER)  chapters = chapters.filter((c) => c.id === FILTER_CHAPTER);
  if (FILTER_PRIORITY) chapters = chapters.filter((c) => c.priority >= FILTER_PRIORITY);

  const estCalls = chapters.length * 7;
  console.log(`Chapters: ${chapters.length} | Est. Gemini calls: ~${estCalls}`);
  console.log(`Daily free budget: 1,500/model × 3 models = 4,500 effective`);
  console.log(`Est. time: ~${Math.round(estCalls*5/60)} min\n`);

  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    console.log(`\n${"─".repeat(50)}`);
    console.log(`[${i+1}/${chapters.length}] ${ch.subject} → ${ch.name}  ${"★".repeat(ch.priority)}`);
    console.log("─".repeat(50));
    await genNotes(ch, done);
    await genFlashcards(ch, done);
    await genMindMap(ch, done);
    await genFormulas(ch, done);
    await genQuestions(ch, done);
  }

  console.log(`\n${"═".repeat(50)}`);
  console.log(`✅ Session done. Gemini calls used: ${requests}`);
  console.log(`Run  node scripts/generate.mjs --status  to see progress`);
  console.log("═".repeat(50));
}

main().catch((e) => { console.error("Fatal:", e.message); process.exit(1); });
