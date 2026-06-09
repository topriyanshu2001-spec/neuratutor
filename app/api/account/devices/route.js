// app/api/account/devices/route.js
// GET  → return student's registered devices
// DELETE → remove a device (free that slot)

import { NextResponse }     from "next/server";
import { getServerSession } from "next-auth";
import { authOptions }      from "@/lib/auth";
import { checkDeviceAllowed } from "@/lib/device";
import prisma               from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET — return registered devices
export async function GET(req) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const devices = await prisma.activeDevice.findMany({
    where:   { userId: session.user.id },
    orderBy: { createdAt: "asc" },
    select:  { id: true, deviceType: true, deviceName: true, lastActiveAt: true, createdAt: true },
  });

  return NextResponse.json({ devices });
}

// DELETE — remove a specific device
export async function DELETE(req) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { deviceType } = await req.json();

  if (!["MOBILE","DESKTOP"].includes(deviceType))
    return NextResponse.json({ error: "Invalid device type" }, { status: 400 });

  await prisma.activeDevice.deleteMany({
    where: { userId: session.user.id, deviceType },
  });

  return NextResponse.json({ ok: true, removed: deviceType });
}

// POST — verify current device is allowed (called on app load)
export async function POST(req) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Skip device check for admins
  if (["INSTITUTE_ADMIN","SUPER_ADMIN"].includes(session.user.role))
    return NextResponse.json({ allowed: true });

  const userAgent = req.headers.get("user-agent") || "";
  const ip        = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
                 || req.headers.get("x-real-ip")
                 || "unknown";

  const result = await checkDeviceAllowed(session.user.id, userAgent, ip, prisma);

  return NextResponse.json(result, { status: result.allowed ? 200 : 403 });
}
