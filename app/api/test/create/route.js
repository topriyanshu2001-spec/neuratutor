import { NextResponse }       from "next/server";
import { getServerSession }   from "next-auth";
import { authOptions }        from "@/lib/auth";
import prisma                 from "@/lib/prisma";
import { getRotatedQuestions } from "@/lib/rotation";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { type, chapterId, subject, questionCount, difficulty } = await req.json();

  const defaults = {
    CHAPTER:   { count: 25,  duration: 30  },
    SUBJECT:   { count: 90,  duration: 90  },
    FULL_MOCK: { count: 180, duration: 200 },
  };

  const cfg   = defaults[type] || defaults.CHAPTER;
  const count = questionCount || cfg.count;

  try {
    let questions = [];

    if (type === "FULL_MOCK") {
      const [bio, chem, phy] = await Promise.all([
        prisma.question.findMany({ where: { chapter: { subject: "Biology"   } }, take: 120 }),
        prisma.question.findMany({ where: { chapter: { subject: "Chemistry" } }, take: 60  }),
        prisma.question.findMany({ where: { chapter: { subject: "Physics"   } }, take: 60  }),
      ]);
      const pick = (arr, n) => [...arr].sort(() => Math.random() - 0.5).slice(0, n);
      questions  = [...pick(bio, 90), ...pick(chem, 45), ...pick(phy, 45)];
    } else if (type === "CHAPTER") {
      // Chapter tests respect the 14-day rotation: unsolved-first, then
      // previously-wrong, within the student's current window. includeAnswers
      // keeps the flat optionA..D shape the test UI expects (answers are
      // stripped into examQs below before sending to the browser).
      questions = await getRotatedQuestions(
        session.user.id, chapterId, difficulty, count, true
      );

      // Fallback to a plain random pool if rotation yields nothing.
      if (!questions.length) {
        const where = { chapterId, ...(difficulty && difficulty !== "mixed" ? { difficulty } : {}) };
        const raw   = await prisma.question.findMany({ where, take: count * 2 });
        questions   = raw.sort(() => Math.random() - 0.5).slice(0, count);
      }
    } else {
      // SUBJECT tests: cross-chapter random selection (rotation is per-chapter).
      const raw  = await prisma.question.findMany({ where: { chapter: { subject } }, take: count * 2 });
      questions  = raw.sort(() => Math.random() - 0.5).slice(0, count);
    }

    if (!questions.length)
      return NextResponse.json({ error: "No questions available yet", ready: false }, { status: 404 });

    const test = await prisma.test.create({
      data: {
        title:      type === "FULL_MOCK" ? "Full Mock Test" : type === "SUBJECT" ? `${subject} Test` : "Chapter Test",
        type,
        duration:   cfg.duration,
        totalMarks: questions.length * 4,
        questions:  { create: questions.map((q, i) => ({ questionId: q.id, orderNum: i + 1 })) },
      },
    });

    const attempt = await prisma.testAttempt.create({
      data: { userId: session.user.id, testId: test.id, totalMarks: questions.length * 4 },
    });

    // Strip answers for exam mode
    const examQs = questions.map(({ correct, explanation, questionHash, source, ...rest }) => rest);

    return NextResponse.json({
      attemptId:  attempt.id,
      testId:     test.id,
      duration:   cfg.duration,
      totalMarks: questions.length * 4,
      questions:  examQs,
      startedAt:  attempt.startedAt,
    });

  } catch (err) {
    console.error("Test create:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
