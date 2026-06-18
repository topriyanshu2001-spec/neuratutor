import { NextResponse }       from "next/server";
import { getServerSession }   from "next-auth";
import { authOptions }        from "@/lib/auth";
import prisma                 from "@/lib/prisma";
import { getRotatedQuestions } from "@/lib/rotation";

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { chapterId } = params;
  const url        = new URL(req.url);
  const difficulty = url.searchParams.get("difficulty");
  const limit      = parseInt(url.searchParams.get("limit") || "20");
  const examMode   = url.searchParams.get("exam") === "true";

  try {
    // 14-day rotation, unsolved-first. includeAnswers so we keep the flat
    // {…, correct, explanation} shape; we strip them below for exam mode.
    let questions = await getRotatedQuestions(
      session.user.id, chapterId, difficulty, limit, true
    );

    // Fallback: if rotation yields nothing (e.g. legacy non-AI source rows),
    // fall back to the plain pool so the chapter never appears empty.
    if (!questions.length) {
      questions = await prisma.question.findMany({
        where:   { chapterId, ...(difficulty && difficulty !== "mixed" ? { difficulty } : {}) },
        take:    limit,
        orderBy: { createdAt: "asc" },
        select:  {
          id: true, question: true,
          optionA: true, optionB: true, optionC: true, optionD: true,
          correct: true, explanation: true,
          difficulty: true, topic: true, ncertRef: true,
          isPYQ: true, pyqYear: true,
        },
      });
    }

    if (!questions.length)
      return NextResponse.json({ error: "Questions not yet generated", ready: false }, { status: 404 });

    // Hide answers in exam mode — revealed after submit
    const result = examMode
      ? questions.map(({ correct, explanation, ...rest }) => rest)
      : questions;

    return NextResponse.json({ questions: result, total: result.length });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
