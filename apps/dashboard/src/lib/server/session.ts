import type { NextResponse } from "next/server";

export const SESSION_COOKIE = "access_token";

// Store the access token in an HttpOnly cookie.
export function setSession(
  response: NextResponse,
  token: string,
  expiresIn: number,
) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: expiresIn,
  });
}

// Remove the session cookie.
export function clearSession(response: NextResponse) {
  setSession(response, "", 0);
}

// Reject state-changing requests from untrusted origins.
export function isTrustedOrigin(request: Request): boolean {
  const origin = process.env.APP_ORIGIN;

  return Boolean(
    origin && request.headers.get("origin") === origin,
  );
}