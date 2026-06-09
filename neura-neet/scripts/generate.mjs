#!/usr/bin/env node
/**
 * ╔═══════════════════════════════════════════════════╗
 * ║         NEET MASTER GENERATION SCRIPT             ║
 * ║         Runs on YOUR LAPTOP — never Vercel         ║
 * ╚═══════════════════════════════════════════════════╝
 *
 * USAGE:
 *   node scripts/generate.mjs                         → everything (skips done)
 *   node scripts/generate.mjs --subject Biology       → one subject
 *   node scripts/generate.mjs --chapter bio_08        → one chapter
 *   node scripts/generate.mjs --type QUESTIONS        → only questions
 *   node scripts/generate.mjs --priority 3            → high priority only
 *   node scripts/generate.mjs --pdfs ./pyqs           → process PYQ PDFs
 *   node scripts/generate.mjs --status                → show progress
 *
 * INSTALL DEPS ONCE:
 *   npm install @google/generative-ai pdf-parse dotenv node-fetch
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import { createHash }          from "crypto";
import { readFileSync, readdirSync, existsSync } from "fs";
import { join, extname }       from "path";
import fetch                   from "node-fetch";
import pdfParse                from "pdf-parse";
import { ALL_CHAPTERS, CHAPTER_MAP, STATS } from "../lib/neet-chapters.js";
import { P }                   from "../lib/prompts.js";

// ─────────────────────────────────────────────
// CONFIG — edit these two lines
// ─────────────────────────────────────────────
const GEMINI_KEY   = process.env.GEMINI_API_KEY || "PASTE_YOUR_KEY_HERE";
const VERCEL_URL   = process.env.VERCEL_URL     || "https://your-app.vercel.app";
const API_SECRET   = process.env.GEN_SECRET     || "PASTE_YOUR_SECRET_HERE";

// ─────────────────────────────────────────────
// SETTINGS
// ─────────────────────────────────────────────
const MODEL      = "gemini-2.0-flash";   // switch to gemini-2.0-flash-lite after November
const THROTTLE   = 3500;                 // ms between AI calls — safe for Gemini free limits
const MAX_RETRY  = 3;

// Questions per chapter per difficulty
const Q_CONFIG = {
  Biology:   { easy: 4, medium: 4, hard: 3 },  // 11 per chapter × 38 = 418
  Chemistry: { easy: 4, medium: 5, hard: 3 },  // 12 per chapter × 29 = 348
  Physics:   { easy: 5, medium: 6, hard: 5 },  // 16 per chapter × 19 = 304
};

// ─────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────
const genAI = new GoogleGenerativeAI(GEMINI_KEY);
let lastCallAt = 0;

// Parse CLI args
const argv   = process.argv.slice(2);
const arg    = (flag) => { const i = argv.indexOf(flag); return i !== -1 ? argv[i + 1] : null; };
const hasArg = (flag) => argv.includes(flag);

const FILTER_SUBJECT  = arg("--subject");
const FILTER_CHAPTER  = arg("--chapter");
const FILTER_TYPE     = arg("--type");
const FILTER_PRIORITY = arg("--priority") ? parseInt(arg("--priority")) : null;
const PDF_DIR         = arg("--pdfs");
const SHOW_STATUS     = hasArg("--status");

// ─────────────────────────────────────────────
// UTILITIES
// ─────────────────────────────────────────────

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function hashQuestion(text) {
  return createHash("sha256")
    .update(text.toLowerCase().replace(/\s+/g, " ").trim())
    .digest("hex")
    .slice(0, 32);
}

function parseJSON(raw) {
  try {
    return JSON.parse(raw.replace(/```json|```/g, "").trim());
  } catch {
    // Try to extract JSON from messy response
    const match = raw.match(/[\[{][\s\S]*[\]}]/);
    if (match) return JSON.parse(match[0]);
    throw new Error("Could not parse JSON from AI response");
  }
}

function log(level, msg) {
  const icons = { info: "ℹ️ ", ok: "✅", warn: "⚠️ ", err: "❌", step: "➤ " };
  console.log(`${icons[level] || "  "} ${msg}`);
}

// ─────────────────────────────────────────────
// AI CALLER — throttle + retry + backoff
// ─────────────────────────────────────────────
async function ai(prompt, maxTokens = 2000) {
  const wait = THROTTLE - (Date.now() - lastCallAt);
  if (wait > 0) await sleep(wait);
  lastCallAt = Date.now();

  for (let attempt = 1; attempt <= MAX_RETRY; attempt++) {
    try {
      const model = genAI.getGenerativeModel({
        model: MODEL,
        generationConfig: { maxOutputTokens: maxTokens, temperature: 0.75 },
      });
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      const isLimit = err?.status === 429 || String(err?.message).includes("quota");
      if (isLimit) {
        const wait = 10000 * attempt;
        log("warn", `Rate limit hit — waiting ${wait / 1000}s (attempt ${attempt}/${MAX_RETRY})`);
        await sleep(wait);
        continue;
      }
      if (attempt === MAX_RETRY) throw err;
      await sleep(3000);
    }
  }
}

// ─────────────────────────────────────────────
// VERCEL API CALLER — save content to DB
// ─────────────────────────────────────────────
async function save(type, chapterId, data) {
  const res = await fetch(`${VERCEL_URL}/api/save-content`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-gen-secret": API_SECRET,
    },
    body: JSON.stringify({ type, chapterId, data }),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Save API error ${res.status}: ${txt}`);
  }

  return res.json();
}

// ─────────────────────────────────────────────
// GET STATUS — what's already done
// ─────────────────────────────────────────────
async function getStatus() {
  const res = await fetch(`${VERCEL_URL}/api/status`, {
    headers: { "x-gen-secret": API_SECRET },
  });
  if (!res.ok) return new Set();
  const { done } = await res.json();
  return new Set(done.map((d) => `${d.chapterId}__${d.type}`));
}

// ─────────────────────────────────────────────
// GENERATORS
// ─────────────────────────────────────────────

async function genNotes(chapter, done) {
  for (const level of ["BEGINNER", "STANDARD", "ADVANCED"]) {
    const key = `${chapter.id}__NOTES_${level}`;
    if (done.has(key)) { log("ok", `Notes ${level} — already done`); continue; }

    log("step", `Generating notes ${level}...`);
    const raw = await ai(P.notes(chapter.subject, chapter.name, level), 2000);
    const data = parseJSON(raw);
    await save(`NOTES_${level}`, chapter.id, data);
    log("ok", `Notes ${level} saved`);
  }
}

async function genFlashcards(chapter, done) {
  const key = `${chapter.id}__FLASHCARDS`;
  if (done.has(key)) { log("ok", "Flashcards — already done"); return; }

  log("step", "Generating flashcards...");
  const raw = await ai(P.flashcards(chapter.subject, chapter.name), 1500);
  const cards = parseJSON(raw);
  await save("FLASHCARDS", chapter.id, cards);
  log("ok", `Flashcards saved (${cards.length})`);
}

async function genMindMap(chapter, done) {
  const key = `${chapter.id}__MINDMAP`;
  if (done.has(key)) { log("ok", "Mind map — already done"); return; }

  log("step", "Generating mind map...");
  const raw = await ai(P.mindmap(chapter.subject, chapter.name), 1200);
  const data = parseJSON(raw);
  await save("MINDMAP", chapter.id, data);
  log("ok", "Mind map saved");
}

async function genFormulas(chapter, done) {
  const key = `${chapter.id}__FORMULAS`;
  if (done.has(key)) { log("ok", "Formulas — already done"); return; }

  log("step", "Generating formulas...");
  const raw = await ai(P.formulas(chapter.subject, chapter.name), 1500);
  const data = parseJSON(raw);
  await save("FORMULAS", chapter.id, data);
  log("ok", `Formulas saved (${data.formulas?.length || 0})`);
}

async function genQuestions(chapter, done) {
  const cfg = Q_CONFIG[chapter.subject];
  const allQuestions = [];
  const topicsCovered = [];

  for (const [difficulty, batches] of Object.entries(cfg)) {
    const key = `${chapter.id}__QUESTIONS_${difficulty.toUpperCase()}`;
    if (done.has(key)) {
      log("ok", `Questions ${difficulty} — already done`);
      continue;
    }

    const diffQuestions = [];

    for (let b = 0; b < batches; b++) {
      log("step", `Questions ${difficulty} batch ${b + 1}/${batches}...`);

      try {
        const raw = await ai(
          P.questions(chapter.subject, chapter.name, difficulty, b + 1, topicsCovered.join(", ")),
          2000
        );
        const batch = parseJSON(raw);

        // Deduplicate using hash
        const deduped = batch.filter((q) => {
          const h = hashQuestion(q.question);
          if (topicsCovered.includes(h)) return false;
          topicsCovered.push(h);
          return true;
        });

        // Add hash to each question before saving
        const withHash = deduped.map((q) => ({
          ...q,
          questionHash: hashQuestion(q.question),
        }));

        diffQuestions.push(...withHash);

        // Track topics to avoid repetition in next batch
        deduped.forEach((q) => {
          if (q.topic && !topicsCovered.includes(q.topic)) {
            topicsCovered.push(q.topic);
          }
        });

        log("ok", `Batch ${b + 1} done (${deduped.length} unique questions)`);
      } catch (err) {
        log("err", `Batch ${b + 1} failed: ${err.message} — skipping`);
      }
    }

    if (diffQuestions.length > 0) {
      await save(`QUESTIONS_${difficulty.toUpperCase()}`, chapter.id, diffQuestions);
      log("ok", `Questions ${difficulty} saved (${diffQuestions.length})`);
      allQuestions.push(...diffQuestions);
    }
  }

  return allQuestions.length;
}

// ─────────────────────────────────────────────
// PDF PROCESSOR — runs entirely local
// Never touches Vercel timeout
// ─────────────────────────────────────────────
async function processPDFs(pdfDir) {
  if (!existsSync(pdfDir)) {
    log("err", `PDF directory not found: ${pdfDir}`);
    return;
  }

  const files = readdirSync(pdfDir).filter((f) => extname(f).toLowerCase() === ".pdf");
  log("info", `Found ${files.length} PDFs in ${pdfDir}`);

  for (const file of files) {
    const filePath = join(pdfDir, file);
    // Extract year from filename e.g. "NEET_2022.pdf" → 2022
    const yearMatch = file.match(/20\d{2}/);
    const year = yearMatch ? parseInt(yearMatch[0]) : 0;

    log("step", `Processing ${file} (year: ${year || "unknown"})...`);

    try {
      // Extract text from PDF — entirely local, no Vercel
      const buffer = readFileSync(filePath);
      const pdfData = await pdfParse(buffer);
      const text = pdfData.text;

      log("info", `  Extracted ${text.length} characters`);

      // Chunk text into 1500-char pieces
      const CHUNK = 1500;
      const chunks = [];
      for (let i = 0; i < text.length; i += CHUNK) {
        chunks.push(text.slice(i, i + CHUNK));
      }

      log("info", `  Processing ${chunks.length} chunks...`);

      const allExtracted = { Biology: [], Chemistry: [], Physics: [] };

      for (let i = 0; i < chunks.length; i++) {
        process.stdout.write(`  Chunk ${i + 1}/${chunks.length}...\r`);

        try {
          // Detect subject from chunk content
          const subjectGuess = chunks[i].includes("organ") || chunks[i].includes("cell")
            ? "Biology"
            : chunks[i].includes("element") || chunks[i].includes("reaction")
            ? "Chemistry"
            : "Physics";

          const raw = await ai(
            P.pyqExtract(chunks[i], year, subjectGuess, i + 1, chunks.length),
            600
          );
          const data = parseJSON(raw);

          if (data.questions?.length) {
            allExtracted[subjectGuess].push(...data.questions);
          }
        } catch {
          // Skip failed chunks silently
        }
      }

      console.log(""); // new line after progress

      // Convert extracted PYQ data to questions using AI
      for (const [subject, items] of Object.entries(allExtracted)) {
        if (!items.length) continue;

        log("info", `  Generating ${items.length} PYQ-based questions for ${subject}...`);

        // Group by chapter
        const byChapter = {};
        for (const item of items) {
          const key = item.chapter || "General";
          if (!byChapter[key]) byChapter[key] = [];
          byChapter[key].push(item);
        }

        for (const [chapterName, topics] of Object.entries(byChapter)) {
          // Find matching chapter ID
          const chapter = ALL_CHAPTERS.find(
            (c) =>
              c.subject === subject &&
              c.name.toLowerCase().includes(chapterName.toLowerCase().slice(0, 8))
          );

          if (!chapter) {
            log("warn", `  No chapter match for: ${chapterName}`);
            continue;
          }

          // Generate questions based on PYQ topics
          const topicList = topics.map((t) => t.topic).join(", ");
          const prompt = `NEET ${year} PYQ question setter.
Subject: ${subject} | Chapter: ${chapter.name}
These topics appeared in ${year} NEET: ${topicList}
Generate 5 NEET-style questions on these specific topics.
Return ONLY valid JSON array:
[{"question":"string","options":{"A":"string","B":"string","C":"string","D":"string"},"correct":"A|B|C|D","explanation":"string","difficulty":"easy|medium|hard","topic":"string","isPYQ":true,"pyqYear":${year},"questionHash":"placeholder"}]`;

          try {
            const raw = await ai(prompt, 1500);
            const questions = parseJSON(raw);
            const withHash = questions.map((q) => ({
              ...q,
              isPYQ: true,
              pyqYear: year,
              questionHash: hashQuestion(q.question),
            }));

            await save("QUESTIONS_PYQ", chapter.id, withHash);
            log("ok", `  Saved ${withHash.length} PYQ questions for ${chapter.name}`);
          } catch (err) {
            log("err", `  Failed for ${chapterName}: ${err.message}`);
          }
        }
      }

      log("ok", `${file} processed`);
    } catch (err) {
      log("err", `Failed to process ${file}: ${err.message}`);
    }
  }
}

// ─────────────────────────────────────────────
// STATUS DISPLAY
// ─────────────────────────────────────────────
async function showStatus() {
  log("info", "Fetching generation status...\n");
  const done = await getStatus();

  const subjects = ["Biology", "Chemistry", "Physics"];
  const types = ["NOTES_STANDARD", "FLASHCARDS", "MINDMAP", "FORMULAS",
                 "QUESTIONS_EASY", "QUESTIONS_MEDIUM", "QUESTIONS_HARD"];

  let totalDone = 0;
  let totalTasks = 0;

  for (const subject of subjects) {
    const chapters = ALL_CHAPTERS.filter((c) => c.subject === subject);
    let subDone = 0;
    const subTotal = chapters.length * types.length;

    for (const ch of chapters) {
      for (const t of types) {
        totalTasks++;
        if (done.has(`${ch.id}__${t}`)) { subDone++; totalDone++; }
      }
    }

    const pct = Math.round((subDone / subTotal) * 100);
    const bar = "█".repeat(Math.round(pct / 5)) + "░".repeat(20 - Math.round(pct / 5));
    console.log(`${subject.padEnd(12)} [${bar}] ${pct}% (${subDone}/${subTotal})`);
  }

  console.log("\n" + "─".repeat(50));
  const totalPct = Math.round((totalDone / totalTasks) * 100);
  console.log(`Overall: ${totalDone}/${totalTasks} tasks (${totalPct}%)`);

  if (totalDone < totalTasks) {
    console.log("\n💡 Run: node scripts/generate.mjs");
    console.log("   Add --priority 3 to do high-priority chapters first");
  } else {
    console.log("\n🎉 All content generated!");
  }
}

// ─────────────────────────────────────────────
// MAIN
// ─────────────────────────────────────────────
async function main() {
  console.log("╔════════════════════════════════════╗");
  console.log("║    NEET Content Generator v1.0     ║");
  console.log("╚════════════════════════════════════╝\n");

  if (SHOW_STATUS) {
    await showStatus();
    return;
  }

  if (PDF_DIR) {
    await processPDFs(PDF_DIR);
    return;
  }

  console.log(`Model:   ${MODEL}`);
  console.log(`API:     ${VERCEL_URL}`);
  console.log(`Chapters: ${STATS.totalChapters} total\n`);
  console.log("Question targets:");
  console.log(`  Biology:   ~${STATS.estimatedQuestions.biology}`);
  console.log(`  Chemistry: ~${STATS.estimatedQuestions.chemistry}`);
  console.log(`  Physics:   ~${STATS.estimatedQuestions.physics}\n`);

  // Get what's already done
  log("info", "Checking what's already done...");
  const done = await getStatus();
  log("info", `${done.size} tasks already completed — skipping those\n`);

  // Filter chapters
  let chapters = [...ALL_CHAPTERS];
  if (FILTER_SUBJECT)  chapters = chapters.filter((c) => c.subject === FILTER_SUBJECT);
  if (FILTER_CHAPTER)  chapters = chapters.filter((c) => c.id === FILTER_CHAPTER);
  if (FILTER_PRIORITY) chapters = chapters.filter((c) => c.priority >= FILTER_PRIORITY);

  log("info", `Processing ${chapters.length} chapters\n`);

  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    console.log(`\n${"─".repeat(50)}`);
    console.log(`[${i + 1}/${chapters.length}] ${ch.subject} → ${ch.name}`);
    console.log(`Priority: ${"★".repeat(ch.priority)}${"☆".repeat(3 - ch.priority)} | Class ${ch.class}`);
    console.log("─".repeat(50));

    const tasks = FILTER_TYPE ? [FILTER_TYPE] : ["NOTES", "FLASHCARDS", "MINDMAP", "FORMULAS", "QUESTIONS"];

    for (const task of tasks) {
      try {
        switch (task) {
          case "NOTES":     await genNotes(ch, done);      break;
          case "FLASHCARDS": await genFlashcards(ch, done); break;
          case "MINDMAP":   await genMindMap(ch, done);    break;
          case "FORMULAS":  await genFormulas(ch, done);   break;
          case "QUESTIONS": await genQuestions(ch, done);  break;
        }
        successCount++;
      } catch (err) {
        log("err", `${task} failed: ${err.message}`);
        errorCount++;
        // Never stop — continue to next task/chapter
      }
    }
  }

  console.log(`\n${"═".repeat(50)}`);
  console.log(`✅ Success: ${successCount} | ❌ Errors: ${errorCount}`);
  console.log("═".repeat(50));

  if (errorCount > 0) {
    console.log("\n💡 Re-run to retry failed tasks (completed ones are skipped automatically)");
    console.log("   node scripts/generate.mjs");
  }
}

main().catch((err) => {
  console.error("\n💥 Fatal error:", err.message);
  process.exit(1);
});

/*
═══════════════════════════════════════════
ESTIMATED RUN TIME (3.5s throttle):
Biology:   38ch × 10 tasks = 380 × 3.5s = ~22 min
Chemistry: 29ch × 10 tasks = 290 × 3.5s = ~17 min
Physics:   19ch × 10 tasks = 190 × 3.5s = ~11 min
Total: ~50 minutes for complete generation
Run once overnight. DB filled forever.
═══════════════════════════════════════════
*/
