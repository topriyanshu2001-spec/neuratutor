/**
 * /api/init/route.js
 * Seeds all 86 chapters + creates super admin
 * Run ONCE after first deploy: GET /api/init?secret=YOUR_GEN_SECRET
 * Safe to re-run — uses upsert so no duplicates
 */

import { NextResponse } from "next/server";
import prisma           from "@/lib/prisma";
import { ALL_CHAPTERS } from "@/lib/neet-chapters";
import bcrypt           from "bcryptjs";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const url    = new URL(req.url);
  const secret = url.searchParams.get("secret");

  if (secret !== process.env.GEN_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results = { chapters: 0, admin: false, errors: [] };

  // ── Seed all chapters ─────────────────────
  for (const ch of ALL_CHAPTERS) {
    try {
      await prisma.chapter.upsert({
        where:  { id: ch.id },
        update: {
          name:     ch.name,
          subject:  ch.subject,
          unit:     ch.unit,
          classNum: ch.class,
          priority: ch.priority,
        },
        create: {
          id:       ch.id,
          name:     ch.name,
          subject:  ch.subject,
          unit:     ch.unit,
          classNum: ch.class,
          priority: ch.priority,
        },
      });
      results.chapters++;
    } catch (err) {
      results.errors.push(`Chapter ${ch.id}: ${err.message}`);
    }
  }

  // ── Create super admin ────────────────────
  try {
    const adminEmail = process.env.SUPER_ADMIN_EMAIL || "admin@neura.app";
    const adminPass  = process.env.SUPER_ADMIN_PASS  || "ChangeMe@123";
    const hashed     = await bcrypt.hash(adminPass, 10);

    await prisma.user.upsert({
      where:  { email: adminEmail },
      update: {},
      create: {
        email:    adminEmail,
        name:     "Super Admin",
        password: hashed,
        role:     "SUPER_ADMIN",
      },
    });

    results.admin = true;
  } catch (err) {
    results.errors.push(`Admin: ${err.message}`);
  }

  return NextResponse.json({
    ok: true,
    message: "Init complete",
    ...results,
    note: "DELETE or DISABLE this route after first use",
  });
}
