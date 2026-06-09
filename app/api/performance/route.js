import { NextResponse }          from "next/server";
import { getServerSession }      from "next-auth";
import { authOptions }           from "@/lib/auth";
import { predictRank } from "@/lib/ai-engine";
import prisma                    from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const uid = session.user.id;

  try {
    const [streak, progress, recentAttempts, mistakeCount] = await Promise.all([
      prisma.studyStreak.findUnique({ where: { userId: uid } }),
      prisma.progress.findMany({
        where:   { userId: uid },
        include: { chapter: { select: { name: true, subject: true, priority: true } } },
        orderBy: { lastStudied: "desc" },
      }),
      prisma.testAttempt.findMany({
        where:   { userId: uid, status: "SUBMITTED" },
        orderBy: { submittedAt: "desc" },
        take:    10,
        include: { test: { select: { title: true, type: true, totalMarks: true } } },
      }),
      prisma.mistakeEntry.count({ where: { userId: uid, isResolved: false } }),
    ]);

    // Subject-wise accuracy
    const subjectStats = { Biology: { right: 0, total: 0 }, Chemistry: { right: 0, total: 0 }, Physics: { right: 0, total: 0 } };
    for (const p of progress) {
      const s = p.chapter.subject;
      if (subjectStats[s]) {
        subjectStats[s].right += p.questionsRight;
        subjectStats[s].total += p.questionsTotal;
      }
    }

    const subjectAccuracy = Object.fromEntries(
      Object.entries(subjectStats).map(([s, v]) => [
        s, v.total > 0 ? Math.round((v.right / v.total) * 100) : 0,
      ])
    );

    // Score trend
    const scoreTrend = recentAttempts
      .filter((a) => a.score !== null)
      .map((a) => ({
        title:      a.test.title,
        score:      a.score,
        totalMarks: a.test.totalMarks,
        percentage: Math.round((a.score / (a.test.totalMarks || 1)) * 100),
        date:       a.submittedAt,
        type:       a.test.type,
      }))
      .reverse();

    // Weak chapters (accuracy < 50%)
    const weakChapters = progress
      .filter((p) => p.questionsTotal >= 5 && p.questionsRight / p.questionsTotal < 0.5)
      .sort((a, b) => (a.questionsRight / a.questionsTotal) - (b.questionsRight / b.questionsTotal))
      .slice(0, 5)
      .map((p) => ({ name: p.chapter.name, subject: p.chapter.subject, accuracy: Math.round((p.questionsRight / p.questionsTotal) * 100) }));

    // Strong chapters
    const strongChapters = progress
      .filter((p) => p.questionsTotal >= 5 && p.questionsRight / p.questionsTotal >= 0.75)
      .slice(0, 5)
      .map((p) => ({ name: p.chapter.name, subject: p.chapter.subject, accuracy: Math.round((p.questionsRight / p.questionsTotal) * 100) }));

    // Total study time
    const sessions = await prisma.studySession.findMany({ where: { userId: uid } });
    const totalMinutes = sessions.reduce((s, ss) => s + ss.durationMin, 0);

    // Rank prediction (only if enough mock tests done)
    let rankPrediction = null;
    const mockAttempts = recentAttempts.filter((a) => a.test.type === "FULL_MOCK");
    if (mockAttempts.length >= 2) {
      rankPrediction = await predictRank(uid).catch(() => null);
    }

    return NextResponse.json({
      streak: {
        current: streak?.currentStreak || 0,
        longest: streak?.longestStreak || 0,
      },
      subjectAccuracy,
      scoreTrend,
      weakChapters,
      strongChapters,
      mistakeCount,
      totalStudyMinutes: totalMinutes,
      totalTestsTaken:   recentAttempts.length,
      rankPrediction,
    });

  } catch (err) {
    console.error("Performance API:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
