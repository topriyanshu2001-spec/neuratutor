/**
 * /api/save-content/route.js
 * Receives generated content from laptop script → saves to Neon DB
 * Protected by secret key — laptop only
 */

import { NextResponse }  from "next/server";
import prisma            from "@/lib/prisma";

export const dynamic = "force-dynamic";

// ─── AUTH ─────────────────────────────────────
function auth(req) {
  return req.headers.get("x-gen-secret") === process.env.GEN_SECRET;
}

// ─── POST — save any content type ─────────────
export async function POST(req) {
  if (!auth(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { type, chapterId, data } = body;

  if (!type || !chapterId || !data) {
    return NextResponse.json({ error: "Missing type, chapterId or data" }, { status: 400 });
  }

  // Mark as in progress
  await prisma.generationLog.upsert({
    where:  { chapterId_type: { chapterId, type } },
    update: { status: "IN_PROGRESS", startedAt: new Date(), error: null },
    create: { chapterId, type, status: "IN_PROGRESS" },
  }).catch(() => {}); // silent — don't block save if log fails

  try {
    let count = 0;

    // ── NOTES ──────────────────────────────────
    if (type.startsWith("NOTES_")) {
      const level = type.replace("NOTES_", ""); // BEGINNER | STANDARD | ADVANCED
      await prisma.note.upsert({
        where:  { chapterId_level: { chapterId, level } },
        update: { content: JSON.stringify(data), updatedAt: new Date() },
        create: { chapterId, level, content: JSON.stringify(data) },
      });
      count = 1;
    }

    // ── FLASHCARDS ─────────────────────────────
    else if (type === "FLASHCARDS") {
      if (!Array.isArray(data)) throw new Error("Flashcards must be an array");
      await prisma.flashcard.deleteMany({ where: { chapterId } });
      const fcStr = (v, d) => v == null ? d : (typeof v === "string" ? v : JSON.stringify(v));
      const validCards = data.filter((c) => c && (c.front || c.back));
      if (validCards.length > 0) {
        await prisma.flashcard.createMany({
          data: validCards.map((c) => ({
            chapterId,
            front:      fcStr(c.front, ""),
            back:       fcStr(c.back, ""),
            difficulty: fcStr(c.difficulty, "medium"),
            tag:        fcStr(c.tag, "concept"),
          })),
        });
      }
      count = validCards.length;
    }

    // ── MINDMAP ────────────────────────────────
    else if (type === "MINDMAP") {
      await prisma.mindMap.upsert({
        where:  { chapterId },
        update: { content: JSON.stringify(data), updatedAt: new Date() },
        create: { chapterId, content: JSON.stringify(data) },
      });
      count = 1;
    }

    // ── FORMULAS ───────────────────────────────
    else if (type === "FORMULAS") {
      let formulas = data.formulas || data;
      if (!Array.isArray(formulas)) {
        // Sometimes AI wraps it differently — try to find an array inside
        if (formulas && typeof formulas === "object") {
          const arr = Object.values(formulas).find((v) => Array.isArray(v));
          formulas = arr || [];
        } else formulas = [];
      }
      const toStr = (v) => v == null ? null : (typeof v === "string" ? v : JSON.stringify(v));
      await prisma.formula.deleteMany({ where: { chapterId } });
      if (formulas.length > 0) {
        await prisma.formula.createMany({
          data: formulas.map((f) => ({
            chapterId,
            name:      toStr(f.name)     || "",
            formula:   toStr(f.formula)  || "",
            variables: toStr(f.variables),
            useCase:   toStr(f.useCase),
            mnemonic:  toStr(f.mnemonic),
          })),
        });
      }
      count = formulas.length;
    }

    // ── QUESTIONS (easy / medium / hard / PYQ) ─
    else if (type.startsWith("QUESTIONS_")) {
      if (!Array.isArray(data)) throw new Error("Questions must be an array");

      let saved = 0;
      let skipped = 0;

      for (const q of data) {
        const hash = q.questionHash;
        if (!hash) continue;

        // Skip duplicates — unique constraint on questionHash
        try {
          await prisma.question.create({
            data: {
              chapterId,
              question:     q.question     || "",
              questionHash: hash,
              optionA:      q.options?.A   || q.optionA || "",
              optionB:      q.options?.B   || q.optionB || "",
              optionC:      q.options?.C   || q.optionC || "",
              optionD:      q.options?.D   || q.optionD || "",
              correct:      q.correct      || "A",
              explanation:  q.explanation  || "",
              ncertRef:     q.ncertRef     || null,
              difficulty:   q.difficulty   || "medium",
              topic:        q.topic        || null,
              isPYQ:        q.isPYQ        || false,
              pyqYear:      q.pyqYear      || null,
              source:       q.isPYQ        ? "PDF" : "AI",
            },
          });
          saved++;
        } catch (e) {
          // Unique constraint violation = duplicate — skip silently
          if (e.code === "P2002") { skipped++; continue; }
          throw e;
        }
      }

      count = saved;
      console.log(`  Questions: ${saved} saved, ${skipped} duplicates skipped`);
    }

    // ── SUBJECT-MIX / MOCK / ELITE-MOCK (saved as questions, no chapter lock) ─
    else if (type === "SUBJECTMIX" || type === "MOCK" || type === "ELITEMOCK") {
      if (!Array.isArray(data)) throw new Error("Must be an array");
      let saved = 0, skipped = 0;
      for (const q of data) {
        const hash = q.questionHash;
        if (!hash) continue;
        try {
          await prisma.question.create({
            data: {
              chapterId,                       // pseudo id like "biology_mix_1" / "mock_1" / "elite_1"
              question:     q.question     || "",
              questionHash: hash,
              optionA:      q.options?.A   || q.optionA || "",
              optionB:      q.options?.B   || q.optionB || "",
              optionC:      q.options?.C   || q.optionC || "",
              optionD:      q.options?.D   || q.optionD || "",
              correct:      q.correct      || "A",
              explanation:  q.explanation  || "",
              ncertRef:     q.ncertRef     || null,
              difficulty:   q.difficulty   || (type === "ELITEMOCK" ? "hard" : "medium"),
              topic:        q.topic        || null,
              isPYQ:        false,
              source:       type,            // SUBJECTMIX | MOCK | ELITEMOCK — lets app filter
            },
          });
          saved++;
        } catch (e) {
          if (e.code === "P2002") { skipped++; continue; }
          throw e;
        }
      }
      count = saved;
      console.log(`  ${type}: ${saved} saved, ${skipped} duplicates skipped`);
    }

    else {
      return NextResponse.json({ error: `Unknown type: ${type}` }, { status: 400 });
    }

    // Mark done
    await prisma.generationLog.update({
      where: { chapterId_type: { chapterId, type } },
      data:  { status: "DONE", count, completedAt: new Date() },
    }).catch(() => {});

    return NextResponse.json({ ok: true, type, chapterId, count });

  } catch (err) {
    console.error(`save-content error [${type}/${chapterId}]:`, err.message);

    await prisma.generationLog.update({
      where: { chapterId_type: { chapterId, type } },
      data:  { status: "FAILED", error: err.message },
    }).catch(() => {});

    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
