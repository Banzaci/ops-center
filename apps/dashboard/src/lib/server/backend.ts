import { isTrustedOrigin } from "./session";
import { currentUserSchema } from "@/features/auth/auth.schemas";

// Retrieve and validate the authenticated user from NestJS.
export async function fetchCurrentUser(token?: string) {
  const headers = { "Cache-Control": "no-store" };

  if (!token) {
    return Response.json(
      { message: "Unauthorized" },
      { status: 401, headers },
    );
  }

  const baseUrl = process.env.API_URL;

  if (!baseUrl) {
    return Response.json(
      { message: "API not configured" },
      { status: 500, headers },
    );
  }

  try {
    const response = await fetch(`${baseUrl}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      return Response.json(
        { message: "Session verification failed" },
        { status: response.status, headers },
      );
    }

    const result = currentUserSchema.safeParse(
      await response.json(),
    );

    if (!result.success) {
      return Response.json(
        { message: "Invalid backend response" },
        { status: 502, headers },
      );
    }

    return Response.json(result.data, { headers });
  } catch {
    return Response.json(
      { message: "Backend unavailable" },
      { status: 502, headers },
    );
  }
}

// Forward authentication requests to the NestJS backend.
export async function forwardAuth(
  request: Request,
  path: "/auth/login" | "/auth/register",
): Promise<Response> {
  if (!isTrustedOrigin(request)) {
    return Response.json({ message: "Forbidden" }, { status: 403 });
  }

  const baseUrl = process.env.API_URL;

  if (!baseUrl) {
    return Response.json(
      { message: "API not configured" },
      { status: 500 },
    );
  }

  const body = await request.json().catch(() => null);

  if (!body) {
    return Response.json(
      { message: "Invalid request" },
      { status: 400 },
    );
  }

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });

    return Response.json(await response.json(), {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { message: "Backend unavailable" },
      { status: 502 },
    );
  }
}