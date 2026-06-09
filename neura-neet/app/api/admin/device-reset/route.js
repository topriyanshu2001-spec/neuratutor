// app/api/admin/device-reset/route.js
import { NextResponse }     from "next/server";
import { getServerSession } from "next-auth";
import { authOptions }      from "@/lib/auth";
import prisma               from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const session = await getServerSession(authOptions);
  if (!session || !["INSTITUTE_ADMIN","SUPER_ADMIN"].includes(session.user.role))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { userId, deviceType } = await req.json();
  if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

  if (deviceType) {
    // Clear specific device type
    await prisma.activeDevice.deleteMany({ where: { userId, deviceType } });
  } else {
    // Clear ALL devices for this user
    await prisma.activeDevice.deleteMany({ where: { userId } });
  }

  return NextResponse.json({ ok: true });
}
