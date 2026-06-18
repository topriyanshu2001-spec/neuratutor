#!/usr/bin/env node
/**
 * ╔══════════════════════════════════════════════════════════╗
 * ║   NEET CONTENT GENERATOR — FREE TIER, CLEAN-RUN EDITION   ║
 * ╚══════════════════════════════════════════════════════════╝
 *
 * Designed to show ✅ not ❌. How it stays clean:
 *   • 6s gap between every call  → 10 RPM (well under 15 limit) = breathing room
 *   • After 1,400 calls in a session, STOPS itself (before the 1,500 daily cap)
 *   • 3-model chain — if one model's quota dies, the next takes over
 *   • On a real daily-limit error it STOPS CLEANLY (never hammers a dead quota)
 *   • DB checked first — done content skipped instantly (resume any day)
 *
 * BUILD YOUR FULL LIBRARY OVER A FEW DAYS — just run the same command daily:
 *   node scripts/generate.mjs --priority 3 --questions 150 --flashcards 50
 *
 * FLAGS:
 *   --questions N    questions per difficulty per chapter (default 30)
 *   --flashcards N   flashcards per chapter (default 20, max ~50)
 *   --priority N     only chapters with priority >= N (3 = most important first)
 *   --subject X      Biology | Chemistry | Physics
 *   --chapter id     single chapter (e.g. bio_01) — good for testing
 *   --mocks N        generate N NTA-style mock papers instead of chapter content
 *   --status         show progress (no API calls)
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

// ── CLEAN-RUN SETTINGS ────────────────────────
const MODEL_CHAIN   = ["gemini-3-flash", "gemini-2.5-flash-lite", "gemini-2.5-flash"];
const CALL_DELAY    = 6000;   // 6s between calls = 10 RPM (breathing room under 15)
const RPM_WAIT      = 70000;  // 70s wait if a per-minute limit is touched
const SESSION_CAP   = 1400;   // stop before daily cap (flash-lite ~1500/day)
const Q_PER_CALL    = 10;     // each questions call returns 10

// ── INIT ──────────────────────────────────────
const genAI = new GoogleGenerativeAI(GEMINI_KEY);
let calls = 0;
let lastCall = 0;

const argv   = process.argv.slice(2);
const getArg = (f) => { const i = argv.indexOf(f); return i !== -1 ? argv[i+1] : null; };
const hasArg = (f) => argv.includes(f);

const Q_TARGET    = getArg("--questions")  ? parseInt(getArg("--questions"))  : 30;
const FC_TARGET   = getArg("--flashcards") ? parseInt(getArg("--flashcards")) : 20;
const FILTER_SUB  = getArg("--subject");
const FILTER_CH   = getArg("--chapter");
const FILTER_PRI  = getArg("--priority") ? parseInt(getArg("--priority")) : null;
const MOCKS       = getArg("--mocks") ? parseInt(getArg("--mocks")) : 0;
const ELITE_MOCKS = getArg("--elite-mocks") ? parseInt(getArg("--elite-mocks")) : 0;
const SUBJ_MIX    = getArg("--subject-mix");                       // Biology | Chemistry | Physics
const MIX_COUNT   = getArg("--mix-count") ? parseInt(getArg("--mix-count")) : 1000;
const SHOW_STATUS = hasArg("--status");

// ── HELPERS ───────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hashQ = (t) => createHash("sha256").update((t||"").toLowerCase().trim()).digest("hex").slice(0,32);

function parseJSON(raw) {
  if (!raw || typeof raw !== "string") throw new Error("empty");
  let s = raw.replace(/```json|```/g, "").trim();
  // Direct parse
  try { return JSON.parse(s); } catch {}
  // Extract the outermost JSON structure
  const m = s.match(/[\[{][\s\S]*[\]}]/);
  if (m) { try { return JSON.parse(m[0]); } catch {} }
  // Truncation recovery: if it's a cut-off array, close it at the last complete object
  if (s.includes("[")) {
    const start = s.indexOf("[");
    let body = s.slice(start);
    const lastObj = body.lastIndexOf("}");
    if (lastObj > 0) {
      const repaired = body.slice(0, lastObj + 1) + "]";
      try { return JSON.parse(repaired); } catch {}
    }
  }
  // Truncation recovery for an object
  if (s.includes("{")) {
    const start = s.indexOf("{");
    let body = s.slice(start);
    const lastClose = body.lastIndexOf("}");
    if (lastClose > 0) {
      try { return JSON.parse(body.slice(0, lastClose + 1)); } catch {}
    }
  }
  throw new Error("bad json");
}
function log(l, m) { const i={info:"ℹ️ ",ok:"✅",warn:"⚠️ ",err:"❌",step:"➤ ",done:"🎉"}; console.log(`${i[l]||"  "}${m}`); }
const isDaily = (e) => { const m=String(e?.message||""); return m.includes("PerDay") || (m.includes("429") && m.includes("Day")); };
const isRPM   = (e) => { const m=String(e?.message||""); return m.includes("429") || m.includes("quota") || m.includes("RATE"); };

function stopForDay(reason) {
  console.log(`\n${"═".repeat(54)}`);
  log("info", reason);
  log("info", `Calls this session: ${calls}`);
  log("info", "Run the SAME command tomorrow — done content is skipped, it resumes automatically.");
  console.log("═".repeat(54));
  process.exit(0);
}

// ── AI CALL — chain + breathing room ──────────
async function callAI(prompt, maxTokens = 2200) {
  // Self-stop before hitting the daily ceiling (keeps the run clean/green)
  if (calls >= SESSION_CAP) {
    stopForDay(`Reached safe session cap (${SESSION_CAP} calls). Stopping BEFORE the daily limit so no errors occur.`);
  }

  const gap = CALL_DELAY - (Date.now() - lastCall);
  if (gap > 0) await sleep(gap);
  lastCall = Date.now();
  calls++;

  let lastErr;
  for (let m = 0; m < MODEL_CHAIN.length; m++) {
    const name = MODEL_CHAIN[m];
    try {
      const model = genAI.getGenerativeModel({ model: name, generationConfig: { maxOutputTokens: maxTokens, temperature: 0.75 } });
      const res = await model.generateContent(prompt);
      const txt = res.response.text();
      if (!txt) throw new Error("empty");
      return txt;
    } catch (err) {
      lastErr = err;
      if (isDaily(err)) {
        if (m < MODEL_CHAIN.length - 1) { log("warn", `${name} daily quota reached → switching to ${MODEL_CHAIN[m+1]} (its quota is separate)`); continue; }
        stopForDay("All 3 models' daily quota used up. Today's work is saved.");
      }
      if (isRPM(err)) {
        log("warn", `${name} per-minute limit — pausing 70s to stay clean...`);
        await sleep(RPM_WAIT); lastCall = Date.now(); calls++;
        try {
          const model = genAI.getGenerativeModel({ model: name, generationConfig: { maxOutputTokens: maxTokens, temperature: 0.75 } });
          const res = await model.generateContent(prompt);
          const txt = res.response.text();
          if (txt) return txt;
        } catch (e2) { lastErr = e2; if (isDaily(e2)) { if (m < MODEL_CHAIN.length-1) continue; stopForDay("Daily quota used up. Saved."); } if (m < MODEL_CHAIN.length-1) continue; }
      }
      if (m < MODEL_CHAIN.length - 1) continue;
      throw err;
    }
  }
  throw lastErr || new Error("all models failed");
}

// ── AI + parse with one retry on bad JSON ─────
async function callJSON(prompt, maxTokens) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const raw = await callAI(prompt, maxTokens);
      return parseJSON(raw);
    } catch (e) {
      if (attempt === 2) throw e;
      // bad json — try once more (AI usually returns clean on retry)
    }
  }
}

// ── SAVE (Vercel, free) ───────────────────────
async function save(type, chapterId, data) {
  const res = await fetch(`${VERCEL_URL}/api/save-content`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-gen-secret": API_SECRET },
    body: JSON.stringify({ type, chapterId, data }),
  });
  if (!res.ok) throw new Error(`save ${res.status}: ${(await res.text()).slice(0,100)}`);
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
async function genNotes(ch, done) {
  const lv = ["BEGINNER","STANDARD","ADVANCED"];
  if (lv.every((l) => done.has(`${ch.id}__NOTES_${l}`))) { log("ok","Notes (3 levels) — already done"); return; }
  for (const level of lv) {
    if (done.has(`${ch.id}__NOTES_${level}`)) { log("ok",`Notes ${level} — already done`); continue; }
    log("step",`Notes ${level}...`);
    try {
      const data = await callJSON(P.notes(ch.subject, ch.name, level), 3000);
      await save(`NOTES_${level}`, ch.id, data);
      log("ok",`Notes ${level} saved`);
    } catch (e) { log("err",`Notes ${level}: ${e.message.slice(0,70)}`); }
  }
}

async function genFlashcards(ch, done) {
  if (done.has(`${ch.id}__FLASHCARDS`)) { log("ok",`Flashcards — already done`); return; }
  const PER = 25; // ask 25 at a time — avoids truncated JSON on big batches
  const rounds = Math.ceil(FC_TARGET / PER);
  const all = [];
  for (let r = 0; r < rounds; r++) {
    const want = Math.min(PER, FC_TARGET - r * PER);
    log("step",`Flashcards ${r+1}/${rounds} (${want})...`);
    try {
      const cards = await callJSON(P.flashcards(ch.subject, ch.name, want), 2500);
      if (Array.isArray(cards)) all.push(...cards);
    } catch (e) { log("err",`Flashcards batch ${r+1}: ${e.message.slice(0,60)}`); }
  }
  // Only save if we got most of what we asked — avoids saving a near-empty set as "done"
  if (all.length >= FC_TARGET * 0.5) {
    try { await save("FLASHCARDS", ch.id, all); log("ok",`Flashcards saved (${all.length})`); }
    catch (e) { log("err",`Flashcards save: ${e.message.slice(0,60)}`); }
  } else if (all.length > 0) {
    log("warn",`Flashcards only got ${all.length}/${FC_TARGET} — leaving undone to retry next run`);
  } else {
    log("err",`Flashcards: got 0 — will retry next run`);
  }
}

async function genMindMap(ch, done) {
  if (done.has(`${ch.id}__MINDMAP`)) { log("ok","Mind map — already done"); return; }
  log("step","Mind map...");
  try { await save("MINDMAP", ch.id, await callJSON(P.mindmap(ch.subject, ch.name), 1500)); log("ok","Mind map saved"); }
  catch (e) { log("err",`Mind map: ${e.message.slice(0,70)}`); }
}

async function genFormulas(ch, done) {
  if (done.has(`${ch.id}__FORMULAS`)) { log("ok","Formulas — already done"); return; }
  log("step","Formulas...");
  try { await save("FORMULAS", ch.id, await callJSON(P.formulas(ch.subject, ch.name), 2000)); log("ok","Formulas saved"); }
  catch (e) { log("err",`Formulas: ${e.message.slice(0,70)}`); }
}

async function genQuestions(ch, done) {
  const batches = Math.ceil(Q_TARGET / Q_PER_CALL); // e.g. 150 → 15 calls per difficulty
  for (const diff of ["easy","medium","hard"]) {
    const key = `${ch.id}__QUESTIONS_${diff.toUpperCase()}`;
    if (done.has(key)) { log("ok",`Questions ${diff} (${Q_TARGET}) — already done`); continue; }

    const all = [];
    const topics = [];
    for (let b = 0; b < batches; b++) {
      log("step",`Questions ${diff} ${b+1}/${batches} (10 each)...`);
      try {
        const batch = await callJSON(P.questions(ch.subject, ch.name, diff, b+1, topics.slice(-12).join(", ")), 3000);
        if (!Array.isArray(batch)) throw new Error("not array");
        for (const q of batch) { all.push({ ...q, questionHash: hashQ(q.question||"") }); if (q.topic) topics.push(q.topic); }
      } catch (e) { log("err",`  batch ${b+1}: ${e.message.slice(0,60)}`); }
    }
    if (all.length) { try { await save(`QUESTIONS_${diff.toUpperCase()}`, ch.id, all); log("ok",`Questions ${diff} saved (${all.length})`); } catch (e) { log("err",`save ${diff}: ${e.message.slice(0,60)}`); } }
  }
}

// ── MOCK PAPERS ───────────────────────────────
async function genMocks(n, done) {
  log("info",`Generating ${n} NTA-style mock papers (Bio 45 + Chem 45 + Phy 45 = 135 Q each)\n`);
  for (let p = 1; p <= n; p++) {
    const key = `mock_${p}__MOCK`;
    if (done.has(key)) { log("ok",`Mock paper ${p} — already done`); continue; }
    console.log(`\n── Mock Paper ${p}/${n} ──`);
    const paper = [];
    for (const sub of ["Biology","Chemistry","Physics"]) {
      log("step",`${sub} section (45 Q)...`);
      try {
        const sec = parseJSON(await callAI(P.mockSection(sub, p, 45), 4000));
        if (Array.isArray(sec)) { for (const q of sec) paper.push({ ...q, subject: sub, questionHash: hashQ(q.question||"") }); log("ok",`${sub} section done (${sec.length})`); }
      } catch (e) { log("err",`${sub}: ${e.message.slice(0,60)}`); }
    }
    if (paper.length) { try { await save("MOCK", `mock_${p}`, paper); log("ok",`Mock paper ${p} saved (${paper.length} Q)`); } catch (e) { log("err",`save mock ${p}: ${e.message.slice(0,60)}`); } }
  }
}

// ── SUBJECT-MIX (cross-topic, 11+12 blended) ──
async function genSubjectMix(subject, count, done) {
  const batches = Math.ceil(count / 10);
  log("info", `Subject-mix: ${count} blended ${subject} questions (${batches} calls)\n`);
  const topics = [];
  let saved = 0;
  for (let b = 0; b < batches; b++) {
    const key = `${subject.toLowerCase()}_mix_${b+1}__SUBJECTMIX`;
    if (done.has(key)) { log("ok", `${subject} mix batch ${b+1} — already done`); continue; }
    log("step", `${subject} mix ${b+1}/${batches}...`);
    try {
      const batch = parseJSON(await callAI(P.subjectMix(subject, b+1, topics.slice(-15).join(", ")), 3000));
      if (!Array.isArray(batch)) throw new Error("not array");
      const withHash = batch.map((q) => ({ ...q, subjectMix: subject, questionHash: hashQ(q.question||"") }));
      batch.forEach((q) => { if (q.topic) topics.push(q.topic); });
      await save("SUBJECTMIX", `${subject.toLowerCase()}_mix_${b+1}`, withHash);
      saved += withHash.length;
      log("ok", `${subject} mix ${b+1} saved (${withHash.length})`);
    } catch (e) { log("err", `${subject} mix ${b+1}: ${e.message.slice(0,60)}`); }
  }
  log("ok", `${subject} mixed total saved this session: ${saved}`);
}

// ── ELITE HARD MOCKS (beyond NTA) ─────────────
async function genEliteMocks(n, done) {
  log("info", `Generating ${n} ELITE-HARD mock papers (JEE-level Phy/Chem, very-hard Bio)`);
  log("warn", `These need YOUR review before students see them (flagged needsReview:true)\n`);
  for (let p = 1; p <= n; p++) {
    const key = `elite_${p}__ELITEMOCK`;
    if (done.has(key)) { log("ok", `Elite mock ${p} — already done`); continue; }
    console.log(`\n── Elite Mock ${p}/${n} ──`);
    const paper = [];
    for (const sub of ["Biology","Chemistry","Physics"]) {
      log("step", `${sub} elite section (45 Q)...`);
      try {
        const sec = parseJSON(await callAI(P.eliteMock(sub, p, 45), 4000));
        if (Array.isArray(sec)) { for (const q of sec) paper.push({ ...q, subject: sub, needsReview: true, questionHash: hashQ(q.question||"") }); log("ok", `${sub} elite done (${sec.length})`); }
      } catch (e) { log("err", `${sub}: ${e.message.slice(0,60)}`); }
    }
    if (paper.length) { try { await save("ELITEMOCK", `elite_${p}`, paper); log("ok", `Elite mock ${p} saved (${paper.length} Q) — REVIEW NEEDED`); } catch (e) { log("err", `save elite ${p}: ${e.message.slice(0,60)}`); } }
  }
}

// ── STATUS ────────────────────────────────────
async function showStatus() {
  const done = await getDone();
  const types = ["NOTES_BEGINNER","NOTES_STANDARD","NOTES_ADVANCED","FLASHCARDS","MINDMAP","FORMULAS","QUESTIONS_EASY","QUESTIONS_MEDIUM","QUESTIONS_HARD"];
  let gT=0,gD=0;
  for (const s of ["Biology","Chemistry","Physics"]) {
    const chs=ALL_CHAPTERS.filter((c)=>c.subject===s);
    const tot=chs.length*types.length;
    const dn=chs.reduce((a,c)=>a+types.filter((t)=>done.has(`${c.id}__${t}`)).length,0);
    const pct=Math.round(dn/tot*100), bar="█".repeat(Math.round(pct/5))+"░".repeat(20-Math.round(pct/5));
    console.log(`${s.padEnd(12)} [${bar}] ${pct}% (${dn}/${tot})`); gT+=tot; gD+=dn;
  }
  console.log(`\nOverall: ${gD}/${gT} (${Math.round(gD/gT*100)}%)`);
  if (gD<gT) log("info","Re-run the same command to continue where you left off.");
  else log("done","ALL CONTENT COMPLETE!");
}

// ── MAIN ──────────────────────────────────────
async function main() {
  console.log("╔════════════════════════════════════════════╗");
  console.log("║  NEET Generator — Clean-Run Free Tier       ║");
  console.log("║  6s breathing • self-stops • resumes daily  ║");
  console.log("╚════════════════════════════════════════════╝\n");

  if (SHOW_STATUS) { await showStatus(); return; }

  log("info","Checking what's already done...");
  const done = await getDone();
  log("info",`${done.size} tasks done — skipping those\n`);

  if (MOCKS > 0) { await genMocks(MOCKS, done); console.log(`\n✅ Session done. Calls: ${calls}`); return; }
  if (ELITE_MOCKS > 0) { await genEliteMocks(ELITE_MOCKS, done); console.log(`\n✅ Session done. Calls: ${calls}`); return; }
  if (SUBJ_MIX) { await genSubjectMix(SUBJ_MIX, MIX_COUNT, done); console.log(`\n✅ Session done. Calls: ${calls}`); return; }

  let chapters = [...ALL_CHAPTERS];
  if (FILTER_SUB)  chapters = chapters.filter((c)=>c.subject===FILTER_SUB);
  if (FILTER_CH)   chapters = chapters.filter((c)=>c.id===FILTER_CH);
  if (FILTER_PRI)  chapters = chapters.filter((c)=>c.priority>=FILTER_PRI);

  const perCh = 1 + 1 + 1 + 1 + Math.ceil(Q_TARGET/Q_PER_CALL)*3; // notes+fc+mind+formula+questions
  console.log(`Questions/difficulty: ${Q_TARGET}  |  Flashcards/chapter: ${FC_TARGET}`);
  console.log(`Chapters: ${chapters.length}  |  ~${perCh} calls/chapter  |  ~${chapters.length*perCh} total calls`);
  console.log(`Daily safe cap: ${SESSION_CAP} calls → spreads over ~${Math.ceil(chapters.length*perCh/SESSION_CAP)} day(s)`);
  console.log(`Pace: 6s/call (10 RPM, safe)\n`);

  for (let i=0;i<chapters.length;i++) {
    const ch=chapters[i];
    console.log(`\n${"─".repeat(54)}`);
    console.log(`[${i+1}/${chapters.length}] ${ch.subject} → ${ch.name}  ${"★".repeat(ch.priority)}`);
    console.log("─".repeat(54));
    await genNotes(ch,done);
    await genFlashcards(ch,done);
    await genMindMap(ch,done);
    await genFormulas(ch,done);
    await genQuestions(ch,done);
  }

  console.log(`\n${"═".repeat(54)}`);
  log("done",`Session complete! Calls used: ${calls}`);
  log("info","Run --status to see overall progress.");
  console.log("═".repeat(54));
}

main().catch((e)=>{ console.error("Fatal:", e.message); process.exit(1); });
