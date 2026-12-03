import { NextResponse } from "next/server";
import { z } from "zod";
import { forwardAuth } from "@/lib/server/backend";
import { setSession } from "@/lib/server/session";

const loginResponseSchema = z.object({
  accessToken: z.string().min(1),
  tokenType: z.literal("Bearer"),
  expiresIn: z.number().int().positive().max(900),
});

// Authenticate the user and establish a browser session.
export async function POST(request: Request) {
  const upstream = await forwardAuth(request, "/auth/login");

  if (!upstream.ok) {
    return upstream;
  }

  const result = loginResponseSchema.safeParse(
    await upstream.json(),
  );

  if (!result.success) {
    return NextResponse.json(
      { message: "Invalid backend response" },
      { status: 502 },
    );
  }

  const response = NextResponse.json(
    { authenticated: true },
    { headers: { "Cache-Control": "no-store" } },
  );

  setSession(
    response,
    result.data.accessToken,
    result.data.expiresIn,
  );

  return response;
}