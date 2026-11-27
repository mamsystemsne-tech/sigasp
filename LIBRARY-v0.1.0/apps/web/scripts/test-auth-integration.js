import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/auth/password.js";

const appUrl = new URL(process.env.APP_URL ?? "");
if (appUrl.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(appUrl.hostname)) {
  throw new Error("Auth integration tests require a loopback APP_URL.");
}

const prisma = new PrismaClient();
const baseUrl = appUrl.origin;
const email = `auth-integration-${randomUUID()}@example.invalid`;
const rateLimitEmail = `auth-rate-limit-${randomUUID()}@example.invalid`;
const password = randomBytes(32).toString("base64url");
const getRateLimitKey = (scope, value) => createHmac("sha256", process.env.AUTH_SECRET)
  .update(`login-${scope}:${value}`)
  .digest("hex");
const hashToken = (token) => createHmac("sha256", process.env.AUTH_SECRET)
  .update(token)
  .digest("hex");
const originHeaders = { origin: baseUrl, "content-type": "application/x-www-form-urlencoded" };
const rateLimitIp = "192.0.2.42";
const rateLimitIpKey = getRateLimitKey("ip", rateLimitIp);
let userId;

async function postLogin(credentials, ip = rateLimitIp) {
  const headers = {
    ...originHeaders,
    ...(process.env.TRUSTED_CLIENT_IP_HEADER ? { [process.env.TRUSTED_CLIENT_IP_HEADER]: ip } : {}),
  };
  return fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers,
    body: new URLSearchParams(credentials),
    redirect: "manual",
  });
}

try {
  const user = await prisma.user.create({
    data: {
      email,
      name: "Temporary integration account",
      passwordHash: await hashPassword(password),
      role: "USER",
    },
  });
  userId = user.id;

  const expiredToken = randomBytes(32).toString("base64url");
  const expiredSession = await prisma.session.create({
    data: {
      tokenHash: hashToken(expiredToken),
      userId,
      expiresAt: new Date(Date.now() - 60_000),
    },
  });
  const expiredAccesses = await Promise.all(Array.from({ length: 4 }, () => fetch(`${baseUrl}/dashboard/v1`, {
    headers: { cookie: `library_session=${expiredToken}` },
    redirect: "manual",
  })));
  for (const expiredAccess of expiredAccesses) {
    assert.equal(expiredAccess.status, 307);
    assert.ok(expiredAccess.headers.get("location").includes("reason=unauthenticated"));
    await expiredAccess.arrayBuffer();
  }
  assert.equal(await prisma.session.findUnique({ where: { id: expiredSession.id } }), null);

  const deniedOrigin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "email=invalid%40example.invalid&password=invalid",
    redirect: "manual",
  });
  assert.equal(deniedOrigin.status, 403, "login must reject requests without a trusted Origin");

  const oversized = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: {
      ...originHeaders,
      ...(process.env.TRUSTED_CLIENT_IP_HEADER ? { [process.env.TRUSTED_CLIENT_IP_HEADER]: rateLimitIp } : {}),
    },
    body: `email=${"a".repeat(9000)}`,
    redirect: "manual",
  });
  assert.equal(oversized.status, 303);
  assert.ok(oversized.headers.get("location").includes("reason=invalid-credentials"));

  for (let attempt = 1; attempt <= 10; attempt += 1) {
    const response = await postLogin({ email: rateLimitEmail, password: "deliberately incorrect" });
    assert.equal(response.status, 303);
    assert.ok(response.headers.get("location").includes("reason=invalid-credentials"));
  }
  const limited = await postLogin({ email: rateLimitEmail, password: "deliberately incorrect" });
  assert.equal(limited.status, 303);
  assert.ok(limited.headers.get("location").includes("reason=too-many-attempts"));

  if (process.env.TRUSTED_CLIENT_IP_HEADER) {
    await prisma.authLoginAttempt.upsert({
      where: { key: rateLimitIpKey },
      create: { key: rateLimitIpKey, attempts: 60, windowStartedAt: new Date() },
      update: { attempts: 60, windowStartedAt: new Date() },
    });
    const limitedByIp = await postLogin(
      { email: `ip-limit-${randomUUID()}@example.invalid`, password: "deliberately incorrect" },
      rateLimitIp,
    );
    assert.equal(limitedByIp.status, 303);
    assert.ok(limitedByIp.headers.get("location").includes("reason=too-many-attempts"));
    const ipAttempt = await prisma.authLoginAttempt.findUnique({ where: { key: rateLimitIpKey } });
    assert.equal(ipAttempt.attempts, 61);
  }

  const login = await postLogin({ email, password }, "192.0.2.43");
  assert.equal(login.status, 303);
  assert.equal(new URL(login.headers.get("location")).pathname, "/dashboard/v1");
  const setCookie = login.headers.get("set-cookie") ?? "";
  const normalizedCookie = setCookie.toLowerCase();
  assert.ok(normalizedCookie.includes("httponly"));
  assert.ok(normalizedCookie.includes("secure"));
  assert.ok(normalizedCookie.includes("samesite=lax"));
  const cookie = setCookie.split(";", 1)[0];
  const sessionToken = cookie.split("=", 2)[1];
  const sessionHash = hashToken(sessionToken);
  assert.equal(await prisma.authLoginAttempt.findUnique({ where: { key: getRateLimitKey("email", email) } }), null);

  const dashboard = await fetch(`${baseUrl}/dashboard/v1`, {
    headers: { cookie },
    redirect: "manual",
  });
  assert.equal(dashboard.status, 200);
  assert.match(await dashboard.text(), /Version 1/);

  const logout = await fetch(`${baseUrl}/api/auth/logout`, {
    method: "POST",
    headers: { ...originHeaders, cookie },
    body: "",
    redirect: "manual",
  });
  assert.equal(logout.status, 303);
  assert.ok(logout.headers.get("location").includes("reason=signed-out"));
  assert.equal(await prisma.session.findUnique({ where: { tokenHash: sessionHash } }), null);

  const revokedDashboard = await fetch(`${baseUrl}/dashboard/v1`, {
    headers: { cookie },
    redirect: "manual",
  });
  assert.equal(revokedDashboard.status, 307);
  assert.ok(revokedDashboard.headers.get("location").includes("reason=unauthenticated"));

  console.info("PASS: Origin/body limits, PostgreSQL email/IP rate limits, scrypt login, secure session, expired-session rejection, protected dashboard, logout revocation.");
} finally {
  if (userId) await prisma.user.deleteMany({ where: { id: userId } });
  await prisma.authLoginAttempt.deleteMany({ where: { key: getRateLimitKey("email", email) } });
  await prisma.authLoginAttempt.deleteMany({ where: { key: getRateLimitKey("email", rateLimitEmail) } });
  await prisma.authLoginAttempt.deleteMany({ where: { key: rateLimitIpKey } });
  await prisma.$disconnect();
}
