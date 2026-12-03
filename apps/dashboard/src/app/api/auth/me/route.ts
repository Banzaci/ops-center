import type { NextRequest } from "next/server";
import { fetchCurrentUser } from "@/lib/server/backend";
import { SESSION_COOKIE } from "@/lib/server/session";

// Retrieve the identity associated with the session cookie.
export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  return fetchCurrentUser(token);
}