import { NextResponse }     from "next/server";
import { getServerSession } from "next-auth";
import { authOptions }      from "@/lib/auth";
import prisma               from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const mm = await prisma.mindMap.findUnique({ where: { chapterId: params.chapterId } });

    if (!mm)
      return NextResponse.json({ error: "Mind map not yet generated", ready: false }, { status: 404 });

    return NextResponse.json({ mindmap: JSON.parse(mm.content) });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
