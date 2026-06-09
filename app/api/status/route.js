/**
 * /api/status/route.js
 * Returns generation progress
 * Used by laptop script to skip already-done tasks
 * Also used by admin dashboard to show progress
 */

import { NextResponse } from "next/server";
import prisma           from "@/lib/prisma";

export const dynamic = "force-dynamic";

function auth(req) {
  // Allow both gen script (secret header) and admin session
  return req.headers.get("x-gen-secret") === process.env.GEN_SECRET;
}

export async function GET(req) {
  if (!auth(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const [logs, questionCounts, noteCounts, flashcardCounts] = await Promise.all([
      // All generation logs
      prisma.generationLog.findMany({
        select: { chapterId: true, type: true, status: true, count: true, completedAt: true },
      }),

      // Question count per subject
      prisma.question.groupBy({
        by: ["chapterId"],
        _count: { id: true },
      }),

      // Note count
      prisma.note.groupBy({
        by: ["level"],
        _count: { id: true },
      }),

      // Flashcard count
      prisma.flashcard.groupBy({
        by: ["chapterId"],
        _count: { id: true },
      }),
    ]);

    // Done set for laptop script: "chapterId__type"
    const done = logs
      .filter((l) => l.status === "DONE")
      .map((l) => ({ chapterId: l.chapterId, type: l.type }));

    // Summary stats
    const totalQuestions = questionCounts.reduce((s, q) => s + q._count.id, 0);
    const totalFlashcards = flashcardCounts.reduce((s, f) => s + f._count.id, 0);

    const byStatus = logs.reduce((acc, l) => {
      acc[l.status] = (acc[l.status] || 0) + 1;
      return acc;
    }, {});

    return NextResponse.json({
      done,
      summary: {
        totalLogs:       logs.length,
        completed:       byStatus.DONE        || 0,
        failed:          byStatus.FAILED      || 0,
        inProgress:      byStatus.IN_PROGRESS || 0,
        totalQuestions,
        totalFlashcards,
        notesByLevel:    noteCounts,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
