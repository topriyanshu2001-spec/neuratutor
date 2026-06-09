// app/api/admin/students/route.js
import { NextResponse }     from "next/server";
import { getServerSession } from "next-auth";
import { authOptions }      from "@/lib/auth";
import prisma               from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !["INSTITUTE_ADMIN","SUPER_ADMIN"].includes(session.user.role))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const students = await prisma.user.findMany({
    where:   { role: "STUDENT" },
    orderBy: { createdAt: "desc" },
    take:    50,
    select:  { id: true, name: true, email: true, createdAt: true, isActive: true },
  });

  return NextResponse.json({ students });
}
