import { forwardAuth } from "@/lib/server/backend";

// Forward account registration to NestJS.
export async function POST(request: Request) {
  return forwardAuth(request, "/auth/register");
}