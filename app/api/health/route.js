/**
 * /api/health/route.js
 * Pinged by UptimeRobot every 5 minutes
 * Keeps both Vercel warm AND Neon DB awake
 * Setup: uptimerobot.com → New Monitor → HTTP → your-app.vercel.app/api/health → 5 min
 */

import { NextResponse } from "next/server";
import prisma           from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Simple DB ping — keeps Neon connection alive
    await prisma.$queryRaw`SELECT 1`;

    return NextResponse.json({
      ok:   true,
      time: new Date().toISOString(),
      db:   "connected",
    });
  } catch (err) {
    // Still return 200 so UptimeRobot doesn't panic
    // but log the DB issue
    console.error("Health check DB error:", err.message);

    return NextResponse.json({
      ok:    false,
      time:  new Date().toISOString(),
      db:    "error",
      error: err.message,
    });
  }
}
