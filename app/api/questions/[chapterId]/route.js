import { NextResponse }     from "next/server";
import { getServerSession } from "next-auth";
import { authOptions }      from "@/lib/auth";
import prisma               from "@/lib/prisma";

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
    const questions = await prisma.question.findMany({
      where:   { chapterId, ...(difficulty ? { difficulty } : {}) },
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

    if (!questions.length)
      return NextResponse.json({ error: "Questions not yet generated", ready: false }, { status: 404 });

    const shuffled = [...questions].sort(() => Math.random() - 0.5);

    // Hide answers in exam mode — revealed after submit
    const result = examMode
      ? shuffled.map(({ correct, explanation, ...rest }) => rest)
      : shuffled;

    return NextResponse.json({ questions: result, total: questions.length });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
