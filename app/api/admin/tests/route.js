import { NextResponse }     from "next/server";
import { getServerSession } from "next-auth";
import { authOptions }      from "@/lib/auth";
import prisma               from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !["INSTITUTE_ADMIN","SUPER_ADMIN"].includes(session.user.role))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const attempts = await prisma.testAttempt.findMany({
    orderBy: { startedAt: "desc" },
    take: 100,
    include: {
      user: { select: { name: true, email: true } },
      test: { select: { title: true, type: true } },
    },
  });

  return NextResponse.json({ attempts });
}
