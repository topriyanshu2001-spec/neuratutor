// ── /api/formulas/[chapterId]/route.js ──────────────
import { NextResponse }     from "next/server";
import { getServerSession } from "next-auth";
import { authOptions }      from "@/lib/auth";
import prisma               from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const formulas = await prisma.formula.findMany({
      where: { chapterId: params.chapterId },
    });

    if (!formulas.length)
      return NextResponse.json({ error: "Formulas not yet generated", ready: false }, { status: 404 });

    return NextResponse.json({ formulas, total: formulas.length });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
