// /api/admin/status - session-based, no secret needed
import { NextResponse }     from "next/server";
import { getServerSession } from "next-auth";
import { authOptions }      from "@/lib/auth";
import prisma               from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !["INSTITUTE_ADMIN","SUPER_ADMIN"].includes(session.user.role))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const [logs, qCount, fcCount] = await Promise.all([
      prisma.generationLog.findMany({
        select: { chapterId: true, type: true, status: true, count: true },
      }),
      prisma.question.count(),
      prisma.flashcard.count(),
    ]);

    const done   = logs.filter((l) => l.status === "DONE");
    const failed = logs.filter((l) => l.status === "FAILED").length;

    return NextResponse.json({
      done:    done.map((d) => ({ chapterId: d.chapterId, type: d.type })),
      summary: {
        completed:       done.length,
        failed,
        totalQuestions:  qCount,
        totalFlashcards: fcCount,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
