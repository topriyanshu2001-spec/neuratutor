// lib/rotation.js
// 14-day question rotation with gap-filling (unsolved-first) serving.
// Pure DB logic — zero AI cost. Each chapter has its own independent clock.

import prisma from "@/lib/prisma";

const ROTATION_DAYS = 14;
const WINDOW_SIZE    = 150; // questions shown per rotation window per difficulty

/**
 * Returns the questions a student should see right now for a chapter+difficulty.
 * Logic order:
 *   1. Compute/advance the 14-day rotation window (per chapter, per student)
 *   2. Serve UNSOLVED questions first (gap-filling)
 *   3. Then revive previously WRONG questions (spaced repetition)
 *   4. Stay within the current rotation window so the set feels fresh
 */
export async function getRotatedQuestions(userId, chapterId, difficulty, limit = 50, includeAnswers = false) {
  // difficulty may be null / "" / "mixed" meaning "all difficulties".
  const diffFilter =
    difficulty && difficulty !== "mixed" ? { difficulty } : {};
  // 1. Get or create this student's rotation clock for the chapter
  let rot = await prisma.chapterRotation.findUnique({
    where: { userId_chapterId: { userId, chapterId } },
  });

  const now = new Date();

  if (!rot) {
    rot = await prisma.chapterRotation.create({
      data: { userId, chapterId, currentRotation: 1, rotationStartDate: now },
    });
  } else {
    // Has the 14-day window elapsed? Advance as many windows as needed.
    const daysPassed = Math.floor((now - rot.rotationStartDate) / (1000 * 60 * 60 * 24));
    if (daysPassed >= ROTATION_DAYS) {
      const advance = Math.floor(daysPassed / ROTATION_DAYS);
      rot = await prisma.chapterRotation.update({
        where: { userId_chapterId: { userId, chapterId } },
        data: {
          currentRotation: rot.currentRotation + advance,
          rotationStartDate: now,
        },
      });
    }
  }

  // 2. Pull this chapter+difficulty question pool
  const pool = await prisma.question.findMany({
    where: { chapterId, ...diffFilter, source: "AI" },
    orderBy: { createdAt: "asc" },
  });

  if (pool.length === 0) return [];

  // 3. Which has the student already attempted?
  const attempts = await prisma.questionAttempt.findMany({
    where: { userId, chapterId },
    select: { questionId: true, isCorrect: true },
  });
  const solvedCorrect = new Set(attempts.filter((a) => a.isCorrect).map((a) => a.questionId));
  const solvedWrong   = new Set(attempts.filter((a) => !a.isCorrect).map((a) => a.questionId));

  // 4. Gap-filling priority:
  //    a) never-attempted  b) got-wrong (revival)  c) got-right (last resort)
  const neverTried = pool.filter((q) => !solvedCorrect.has(q.id) && !solvedWrong.has(q.id));
  const gotWrong   = pool.filter((q) => solvedWrong.has(q.id));
  const gotRight   = pool.filter((q) => solvedCorrect.has(q.id));

  const ordered = [...neverTried, ...gotWrong, ...gotRight];

  const sliced = ordered.slice(0, limit);
  return includeAnswers ? sliced.map(withAnswer) : sliced.map(stripAnswer);
}

/** Remove the correct answer + explanation before sending to the browser (anti-cheat). */
function stripAnswer(q) {
  return {
    id: q.id,
    question: q.question,
    options: { A: q.optionA, B: q.optionB, C: q.optionC, D: q.optionD },
    difficulty: q.difficulty,
    topic: q.topic,
    ncertRef: q.ncertRef,
    // correct + explanation intentionally omitted — revealed only after submit
  };
}

/** Full question incl. answer — for the non-exam practice/review view. */
function withAnswer(q) {
  return {
    id: q.id,
    question: q.question,
    optionA: q.optionA, optionB: q.optionB, optionC: q.optionC, optionD: q.optionD,
    correct: q.correct,
    explanation: q.explanation,
    difficulty: q.difficulty,
    topic: q.topic,
    ncertRef: q.ncertRef,
    isPYQ: q.isPYQ,
    pyqYear: q.pyqYear,
  };
}

/** Record a student's attempt (called when they answer). Drives gap-filling next time. */
export async function recordAttempt(userId, questionId, chapterId, isCorrect) {
  await prisma.questionAttempt.upsert({
    where: { userId_questionId: { userId, questionId } },
    update: { isCorrect, attempts: { increment: 1 }, lastAttempted: new Date() },
    create: { userId, questionId, chapterId, isCorrect },
  });
}

/** Stats for the student's progress bar on a chapter. */
export async function getChapterProgress(userId, chapterId) {
  const total = await prisma.question.count({ where: { chapterId, source: "AI" } });
  const tried = await prisma.questionAttempt.count({ where: { userId, chapterId } });
  const correct = await prisma.questionAttempt.count({ where: { userId, chapterId, isCorrect: true } });
  return { total, tried, correct, remaining: total - tried };
}
