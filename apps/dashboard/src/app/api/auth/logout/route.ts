import { NextResponse } from "next/server";
import { clearSession, isTrustedOrigin } from "@/lib/server/session";

// Remove the authenticated browser session.
export async function POST(request: Request) {
  if (!isTrustedOrigin(request)) {
    return NextResponse.json(
      { message: "Forbidden" },
      { status: 403 },
    );
  }

  const response = NextResponse.json({
    authenticated: false,
  });

  clearSession(response);

  return response;
}