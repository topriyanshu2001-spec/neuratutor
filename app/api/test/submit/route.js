import { NextResponse }     from "next/server";
import { getServerSession } from "next-auth";
import { authOptions }      from "@/lib/auth";
import prisma               from "@/lib/prisma";
import { recordAttempt }    from "@/lib/rotation";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { attemptId, answers, timeTaken } = await req.json();

  if (!attemptId || !answers?.length)
    return NextResponse.json({ error: "Missing data" }, { status: 400 });

  try {
    const attempt = await prisma.testAttempt.findFirst({
      where: { id: attemptId, userId: session.user.id, status: "IN_PROGRESS" },
    });
    if (!attempt) return NextResponse.json({ error: "Attempt not found" }, { status: 404 });

    // Fetch correct answers
    const qIds      = answers.map((a) => a.questionId);
    const questions = await prisma.question.findMany({
      where:  { id: { in: qIds } },
      select: { id: true, correct: true, chapterId: true },
    });
    const qMap = Object.fromEntries(questions.map((q) => [q.id, q]));

    // Score: +4 correct, -1 wrong, 0 skipped
    let score = 0, correct = 0, wrong = 0, skipped = 0;

    const answerRows = answers.map((a) => {
      const q         = qMap[a.questionId];
      const isCorrect = a.selected ? a.selected === q?.correct : null;
      if (isCorrect === true)       { score += 4; correct++; }
      else if (isCorrect === false) { score -= 1; wrong++;   }
      else                          { skipped++;             }
      return { attemptId, questionId: a.questionId, selected: a.selected || null, isCorrect, timeTaken: a.timeTaken || null };
    });

    await prisma.testAnswer.createMany({ data: answerRows });

    await prisma.testAttempt.update({
      where: { id: attemptId },
      data:  { status: "SUBMITTED", submittedAt: new Date(), score, timeTaken: timeTaken || null },
    });

    // Save mistakes
    const mistakes = answerRows
      .filter((a) => a.isCorrect === false)
      .map((a) => ({ userId: session.user.id, questionId: a.questionId, selectedAns: a.selected }));
    if (mistakes.length)
      await prisma.mistakeEntry.createMany({ data: mistakes, skipDuplicates: true });

    // Update chapter progress
    const chStats = {};
    for (const a of answerRows) {
      const q = qMap[a.questionId];
      if (!q) continue;
      if (!chStats[q.chapterId]) chStats[q.chapterId] = { right: 0, total: 0 };
      chStats[q.chapterId].total++;
      if (a.isCorrect) chStats[q.chapterId].right++;
    }
    for (const [cId, s] of Object.entries(chStats)) {
      await prisma.progress.upsert({
        where:  { userId_chapterId: { userId: session.user.id, chapterId: cId } },
        update: { questionsTotal: { increment: s.total }, questionsRight: { increment: s.right }, lastStudied: new Date() },
        create: { userId: session.user.id, chapterId: cId, questionsTotal: s.total, questionsRight: s.right, lastStudied: new Date() },
      }).catch(() => {});
    }

    // Record per-question attempts so the 14-day rotation can serve
    // unsolved-first next time. Skip un-answered (skipped) questions —
    // only an actual answer counts as "tried". (Best-effort; never blocks submit.)
    await Promise.all(
      answerRows
        .filter((a) => a.isCorrect !== null)
        .map((a) => {
          const q = qMap[a.questionId];
          if (!q?.chapterId) return null;
          return recordAttempt(session.user.id, a.questionId, q.chapterId, a.isCorrect).catch(() => {});
        })
        .filter(Boolean)
    );

    // Return with full answers and explanations
    const fullQs = await prisma.question.findMany({
      where:  { id: { in: qIds } },
      select: { id: true, question: true, optionA: true, optionB: true, optionC: true, optionD: true, correct: true, explanation: true, difficulty: true, topic: true, ncertRef: true },
    });

    return NextResponse.json({
      score,
      totalMarks:  attempt.totalMarks,
      percentage:  Math.round((score / (attempt.totalMarks || 1)) * 100),
      correct, wrong, skipped,
      questions: fullQs,
      answers:   answerRows,
    });

  } catch (err) {
    console.error("Test submit:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
