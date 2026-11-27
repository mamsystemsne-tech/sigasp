import { NextResponse } from "next/server";
import { z } from "zod";
import { burnPasswordVerification, verifyPassword } from "@/lib/auth/password";
import { clearLoginAttempts, consumeLoginAttempt, getTrustedClientIp } from "@/lib/auth/rate-limit";
import { createSession, getSessionCookieOptions, SESSION_COOKIE } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(256),
});
const MAX_LOGIN_BODY_BYTES = 8192;

function hasTrustedOrigin(request) {
  const origin = request.headers.get("origin");
  const appUrl = process.env.APP_URL;
  if (!origin || !appUrl) return false;

  try {
    return new URL(origin).origin === new URL(appUrl).origin;
  } catch {
    return false;
  }
}

function redirectToLogin(request, reason) {
  const response = NextResponse.redirect(new URL(`/login?reason=${reason}`, request.url), 303);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

async function readLoginCredentials(request) {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  const contentLength = Number(request.headers.get("content-length"));
  if (
    contentType !== "application/x-www-form-urlencoded"
    || (Number.isFinite(contentLength) && contentLength > MAX_LOGIN_BODY_BYTES)
  ) {
    return null;
  }

  const reader = request.body?.getReader();
  if (!reader) return null;

  const chunks = [];
  let bodyLength = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bodyLength += value.byteLength;
    if (bodyLength > MAX_LOGIN_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  const body = new Uint8Array(bodyLength);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new URLSearchParams(new TextDecoder().decode(body));
}

export async function POST(request) {
  if (!hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403 });
  }

  const formData = await readLoginCredentials(request);
  const credentials = loginSchema.safeParse({
    email: formData?.get("email"),
    password: formData?.get("password"),
  });
  if (!credentials.success) return redirectToLogin(request, "invalid-credentials");

  const clientIp = getTrustedClientIp(request);
  const withinLimit = await consumeLoginAttempt(credentials.data.email, clientIp);
  if (!withinLimit) return redirectToLogin(request, "too-many-attempts");

  const user = await prisma.user.findUnique({
    where: { email: credentials.data.email },
    select: { id: true, passwordHash: true, isActive: true },
  });
  const passwordMatches = user
    ? await verifyPassword(credentials.data.password, user.passwordHash)
    : (await burnPasswordVerification(credentials.data.password), false);

  if (!user || !user.isActive || !passwordMatches) {
    return redirectToLogin(request, "invalid-credentials");
  }

  await clearLoginAttempts(credentials.data.email);
  const session = await createSession(user.id);
  const response = NextResponse.redirect(new URL("/dashboard/v1", request.url), 303);
  response.cookies.set(SESSION_COOKIE, session.token, {
    ...getSessionCookieOptions(),
    expires: session.expiresAt,
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
