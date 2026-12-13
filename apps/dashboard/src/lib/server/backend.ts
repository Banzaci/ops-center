import { currentUserSchema } from "@/features/auth/auth.schemas";
import { isTrustedOrigin } from "@/lib/server/session";
import { z } from "zod";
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

// Define explicitly permitted backend endpoints.
// Define explicitly permitted backend endpoints.
function getAllowedMethods(path: string[]): string[] {
  if (path[0] !== "projects") {
    return [];
  }

  if (path.length === 1) {
    return ["GET", "POST"];
  }

  if (!z.uuid().safeParse(path[1]).success) {
    return [];
  }

  if (path.length === 2) {
    return ["GET", "PATCH", "DELETE"];
  }

  if (path.length === 3 && path[2] === "incidents") {
    return ["GET"];
  }

  // Allow retrieval of stored incident analyses.
  if (
    path.length === 5 &&
    path[2] === "incidents" &&
    z.uuid().safeParse(path[3]).success &&
    path[4] === "analysis"
  ) {
    return ["GET"];
  }
  // Allow explicitly supported recovery endpoints.
  if (
    path[2] === "incidents" &&
    z.uuid().safeParse(path[3]).success &&
    path[4] === "recovery"
  ) {
    if (path.length === 5) {
      return ["GET"];
    }

    if (
      path.length === 6 &&
      ["approve", "reject", "execute"].includes(path[5])
    ) {
      return ["POST"];
    }

    return [];
  }
  if (path[2] !== "services") {
    return [];
  }

  if (path.length === 3) {
    return ["GET", "POST"];
  }
  if (
    path.length === 5 &&
    z.uuid().safeParse(path[3]).success &&
    path[4] === "logs"
  ) {
    return ["GET"];
  }

  if (
    path.length === 5 &&
    z.uuid().safeParse(path[3]).success &&
    path[4] === "monitoring"
  ) {
    return ["GET", "PUT"];
  }
  if (
    path.length === 5 &&
    z.uuid().safeParse(path[3]).success &&
    path[4] === "analysis"
  ) {
    return ["POST"];
  }
  return [];
}

// Forward authenticated requests to permitted backend endpoints.
export async function forwardProtected(
  request: Request,
  path: string[],
  token?: string,
): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };
  const methods = getAllowedMethods(path);

  if (!methods.length) {
    return Response.json(
      { message: "Not found" },
      { status: 404, headers },
    );
  }

  if (!methods.includes(request.method)) {
    return Response.json(
      { message: "Method not allowed" },
      {
        status: 405,
        headers: {
          ...headers,
          Allow: methods.join(", "),
        },
      },
    );
  }

  if (request.method !== "GET" && !isTrustedOrigin(request)) {
    return Response.json(
      { message: "Forbidden" },
      { status: 403, headers },
    );
  }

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

  const requestHeaders = new Headers({
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  });

  let body: string | undefined;

  if (["POST", "PATCH", "PUT"].includes(request.method)) {
    const data = await request.json().catch(() => null);

    if (data === null) {
      return Response.json(
        { message: "Invalid request" },
        { status: 400, headers },
      );
    }

    requestHeaders.set("Content-Type", "application/json");
    body = JSON.stringify(data);
  }

  try {
    const response = await fetch(
      `${baseUrl}/${path.join("/")}`,
      {
        method: request.method,
        headers: requestHeaders,
        body,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(
          path[4] === "analysis" ? 120_000 : 10_000,
        ),
      },
    );

    if (response.status === 204) {
      return new Response(null, {
        status: 204,
        headers,
      });
    }

    return Response.json(await response.json(), {
      status: response.status,
      headers,
    });
  } catch {
    return Response.json(
      { message: "Backend unavailable" },
      { status: 502, headers },
    );
  }
}