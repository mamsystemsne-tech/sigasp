import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { prisma } from "@/lib/prisma";

export const LOGIN_ATTEMPT_LIMIT = 10;
export const LOGIN_IP_ATTEMPT_LIMIT = 60;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 15 * 60 * 1000;
const RETAIN_WINDOW_MS = 24 * 60 * 60 * 1000;
let lastCleanupAt = 0;
const trustedIpHeaders = new Set(["x-real-ip", "x-forwarded-for"]);

function getAuthSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32 || secret === "replace-with-a-random-secret-of-at-least-32-bytes") {
    throw new Error("AUTH_SECRET must be configured with at least 32 random bytes.");
  }
  return secret;
}

function getLoginKey(scope, value) {
  return createHmac("sha256", getAuthSecret())
    .update(`login-${scope}:${value}`)
    .digest("hex");
}

export function getTrustedClientIp(request) {
  const headerName = process.env.TRUSTED_CLIENT_IP_HEADER?.trim().toLowerCase();
  if (!headerName) return null;
  if (!trustedIpHeaders.has(headerName)) {
    throw new Error("TRUSTED_CLIENT_IP_HEADER must be x-real-ip or x-forwarded-for.");
  }

  const value = request.headers.get(headerName)?.trim();
  if (!value || value.includes(",") || isIP(value) === 0) {
    throw new Error(`The trusted ${headerName} header must contain one valid IP address.`);
  }
  return value;
}

async function consumeAttempt(key, limit, now) {
  const windowStartedAt = new Date(now.getTime() - LOGIN_WINDOW_MS);
  const [attempt] = await prisma.$queryRaw`
    INSERT INTO "auth_login_attempts" ("key", "attempts", "window_started_at")
    VALUES (${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "attempts" = CASE
        WHEN "auth_login_attempts"."window_started_at" <= ${windowStartedAt} THEN 1
        ELSE "auth_login_attempts"."attempts" + 1
      END,
      "window_started_at" = CASE
        WHEN "auth_login_attempts"."window_started_at" <= ${windowStartedAt} THEN ${now}
        ELSE "auth_login_attempts"."window_started_at"
      END
    RETURNING "attempts"
  `;
  if (!attempt) throw new Error("Failed to record login attempt.");
  return attempt.attempts <= limit;
}

export async function consumeLoginAttempt(email, clientIp = null, now = new Date()) {
  if (now.getTime() - lastCleanupAt >= CLEANUP_INTERVAL_MS) {
    await prisma.authLoginAttempt.deleteMany({
      where: { windowStartedAt: { lte: new Date(now.getTime() - RETAIN_WINDOW_MS) } },
    });
    lastCleanupAt = now.getTime();
  }

  const emailAttempt = consumeAttempt(getLoginKey("email", email), LOGIN_ATTEMPT_LIMIT, now);
  const ipAttempt = clientIp
    ? consumeAttempt(getLoginKey("ip", clientIp), LOGIN_IP_ATTEMPT_LIMIT, now)
    : Promise.resolve(true);
  const [emailAllowed, ipAllowed] = await Promise.all([emailAttempt, ipAttempt]);
  return emailAllowed && ipAllowed;
}

export async function clearLoginAttempts(email) {
  await prisma.authLoginAttempt.deleteMany({
    where: { key: getLoginKey("email", email) },
  });
}
