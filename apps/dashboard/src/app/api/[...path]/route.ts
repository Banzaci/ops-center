import type { NextRequest } from "next/server";
import { forwardProtected } from "@/lib/server/backend";
import { SESSION_COOKIE } from "@/lib/server/session";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

// Forward requests using the authenticated session.
async function handler(
  request: NextRequest,
  context: RouteContext,
) {
  const { path } = await context.params;
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  return forwardProtected(request, path, token);
}

export {
  handler as GET,
  handler as POST,
  handler as PUT,
  handler as PATCH,
  handler as DELETE,
};