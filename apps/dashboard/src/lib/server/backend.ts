import { isTrustedOrigin } from "./session";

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