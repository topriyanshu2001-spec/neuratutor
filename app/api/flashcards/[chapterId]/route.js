import { NextResponse }     from "next/server";
import { getServerSession } from "next-auth";
import { authOptions }      from "@/lib/auth";
import prisma               from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { chapterId } = params;

  try {
    const cards = await prisma.flashcard.findMany({
      where:   { chapterId },
      orderBy: { difficulty: "asc" },
    });

    if (!cards.length)
      return NextResponse.json({ error: "Flashcards not yet generated", ready: false }, { status: 404 });

    await prisma.progress.upsert({
      where:  { userId_chapterId: { userId: session.user.id, chapterId } },
      update: { flashcardsDone: { increment: 1 }, lastStudied: new Date() },
      create: { userId: session.user.id, chapterId, flashcardsDone: 1 },
    }).catch(() => {});

    return NextResponse.json({ cards, total: cards.length });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
