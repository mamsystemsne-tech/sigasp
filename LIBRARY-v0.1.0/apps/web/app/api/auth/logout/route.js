import { NextResponse } from "next/server";
import { revokeSession, getSessionCookieOptions, SESSION_COOKIE } from "@/lib/auth/session";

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

export async function POST(request) {
  if (!hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403 });
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  await revokeSession(token);

  const response = NextResponse.redirect(new URL("/login?reason=signed-out", request.url), 303);
  response.cookies.set(SESSION_COOKIE, "", {
    ...getSessionCookieOptions(),
    expires: new Date(0),
    maxAge: 0,
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
