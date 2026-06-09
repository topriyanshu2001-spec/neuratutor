/**
 * /api/notes/[chapterId]/route.js
 * Serves pre-generated notes from DB — zero AI calls
 */

import { NextResponse }     from "next/server";
import { getServerSession } from "next-auth";
import { authOptions }      from "@/lib/auth";
import prisma               from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { chapterId } = params;
  const url   = new URL(req.url);
  const level = (url.searchParams.get("level") || "STANDARD").toUpperCase();

  try {
    const [note, chapter] = await Promise.all([
      prisma.note.findUnique({
        where: { chapterId_level: { chapterId, level } },
      }),
      prisma.chapter.findUnique({
        where:  { id: chapterId },
        select: { id: true, name: true, subject: true, unit: true, classNum: true },
      }),
    ]);

    if (!chapter) return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    if (!note)    return NextResponse.json({ error: "Notes not yet generated", ready: false }, { status: 404 });

    // Mark notes as read for progress tracking
    await prisma.progress.upsert({
      where:  { userId_chapterId: { userId: session.user.id, chapterId } },
      update: { notesRead: true, lastStudied: new Date() },
      create: { userId: session.user.id, chapterId, notesRead: true, lastStudied: new Date() },
    }).catch(() => {});

    // Update study session
    await updateStudySession(session.user.id, chapter.subject);

    return NextResponse.json({
      chapter,
      level,
      notes:     JSON.parse(note.content),
      updatedAt: note.updatedAt,
    });

  } catch (err) {
    console.error("Notes API error:", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

async function updateStudySession(userId, subject) {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existing = await prisma.studySession.findFirst({
      where: { userId, date: { gte: today } },
    });

    if (existing) {
      await prisma.studySession.update({
        where: { id: existing.id },
        data:  { durationMin: { increment: 2 } },
      });
    } else {
      await prisma.studySession.create({
        data: { userId, durationMin: 2, subject },
      });
      // Update streak
      await updateStreak(userId);
    }
  } catch (_) {}
}

async function updateStreak(userId) {
  try {
    const streak = await prisma.studyStreak.findUnique({ where: { userId } });
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    const lastDate = streak?.lastStudyDate;
    const studiedYesterday = lastDate && new Date(lastDate) >= yesterday;
    const newStreak = studiedYesterday ? (streak.currentStreak + 1) : 1;

    await prisma.studyStreak.upsert({
      where:  { userId },
      update: {
        currentStreak: newStreak,
        longestStreak: Math.max(newStreak, streak?.longestStreak || 0),
        lastStudyDate: new Date(),
      },
      create: {
        userId,
        currentStreak: 1,
        longestStreak: 1,
        lastStudyDate: new Date(),
      },
    });
  } catch (_) {}
}
