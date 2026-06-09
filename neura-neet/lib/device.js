/**
 * lib/device.js
 * Device detection, fingerprinting, and lock enforcement
 * Runs server-side on every login
 */

import { createHash } from "crypto";

// ─── DEVICE TYPE DETECTION ────────────────────
export function getDeviceType(userAgent = "") {
  const ua = userAgent.toLowerCase();
  if (/iphone|ipad|android|mobile|blackberry|windows phone|opera mini|silk/i.test(ua)) {
    return "MOBILE";
  }
  return "DESKTOP";
}

// ─── DEVICE NAME (human readable) ────────────
export function getDeviceName(userAgent = "") {
  const ua = userAgent;

  // Browser
  let browser = "Unknown Browser";
  if (ua.includes("Chrome") && !ua.includes("Edg"))  browser = "Chrome";
  else if (ua.includes("Firefox"))                   browser = "Firefox";
  else if (ua.includes("Safari") && !ua.includes("Chrome")) browser = "Safari";
  else if (ua.includes("Edg"))                       browser = "Edge";
  else if (ua.includes("Opera") || ua.includes("OPR")) browser = "Opera";

  // OS
  let os = "Unknown OS";
  if (ua.includes("Windows NT 10"))  os = "Windows 10/11";
  else if (ua.includes("Windows"))   os = "Windows";
  else if (ua.includes("Mac OS X"))  os = "MacOS";
  else if (ua.includes("iPhone"))    os = "iPhone";
  else if (ua.includes("iPad"))      os = "iPad";
  else if (ua.includes("Android"))   os = "Android";
  else if (ua.includes("Linux"))     os = "Linux";

  return `${browser} on ${os}`;
}

// ─── DEVICE HASH ──────────────────────────────
// Creates stable fingerprint from User-Agent + IP
// Same device = same hash across sessions
export function getDeviceHash(userAgent = "", ip = "") {
  const raw = `${userAgent}__${ip.split(".").slice(0, 3).join(".")}`;
  return createHash("sha256").update(raw).digest("hex").slice(0, 32);
}

// ─── CHECK DEVICE ALLOWED ─────────────────────
// Returns { allowed: true } or { allowed: false, reason: "..." }
export async function checkDeviceAllowed(userId, userAgent, ip, prisma) {
  const deviceType = getDeviceType(userAgent);
  const deviceHash = getDeviceHash(userAgent, ip);
  const deviceName = getDeviceName(userAgent);

  // Look for existing device of this type for this user
  const existing = await prisma.activeDevice.findUnique({
    where: { userId_deviceType: { userId, deviceType } },
  });

  // No device registered of this type → allow and register
  if (!existing) {
    await prisma.activeDevice.create({
      data: { userId, deviceType, deviceHash, deviceName, ipAddress: ip },
    });
    return { allowed: true, deviceType, deviceName, isNew: true };
  }

  // Same device registered → allow and update last active
  if (existing.deviceHash === deviceHash) {
    await prisma.activeDevice.update({
      where: { userId_deviceType: { userId, deviceType } },
      data:  { lastActiveAt: new Date(), ipAddress: ip },
    });
    return { allowed: true, deviceType, deviceName, isNew: false };
  }

  // Different device of same type → BLOCK
  const typeLabel = deviceType === "MOBILE" ? "mobile" : "laptop/desktop";
  return {
    allowed:    false,
    deviceType,
    deviceName,
    reason:     `blocked_different_${deviceType.toLowerCase()}`,
    message:    `You already have a ${typeLabel} registered on this account. Remove the old ${typeLabel} from account settings to use a new one.`,
    registered: {
      name:       existing.deviceName,
      lastActive: existing.lastActiveAt,
    },
  };
}

// ─── RATE LIMIT CHECK ─────────────────────────
// Max 10 failed login attempts per email per 15 minutes
export async function checkRateLimit(email, ip, prisma) {
  const since = new Date(Date.now() - 15 * 60 * 1000); // 15 min ago

  const attempts = await prisma.loginAttempt.count({
    where: {
      OR: [{ email }, { ip }],
      success:   false,
      createdAt: { gte: since },
    },
  });

  return attempts < 10;
}

export async function logLoginAttempt(email, ip, success, prisma) {
  await prisma.loginAttempt.create({
    data: { email, ip, success },
  }).catch(() => {}); // silent — never break login flow
}
