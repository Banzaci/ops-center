import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { NextRequest } from "next/server";
import { GET as me } from "./me/route";
import { SESSION_COOKIE } from "@/lib/server/session";
import { POST as login } from "./login/route";
import { POST as register } from "./register/route";
import { POST as logout } from "./logout/route";

// Create a simulated browser request.
function createRequest(origin = "http://localhost:3000") {
  return new Request("http://localhost:3000/api/auth", {
    method: "POST",
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: "test@example.com",
      password: "ExamplePassword123!",
    }),
  });
}

describe("Authentication BFF", () => {
  // Configure the test environment.
  beforeEach(() => {
    vi.stubEnv("API_URL", "http://localhost:3001/v1");
    vi.stubEnv("APP_ORIGIN", "http://localhost:3000");
  });

  // Restore mocked dependencies.
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  // Verify that registration is forwarded.
  it("should register an account", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      Response.json({ role: "OWNER" }, { status: 201 }),
    ));

    const response = await register(createRequest());

    expect(response.status).toBe(201);
  });

  // Verify that JWT is stored without exposing it in JSON.
  it("should establish a session", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      Response.json({
        accessToken: "test-token",
        tokenType: "Bearer",
        expiresIn: 900,
      }),
    ));

    const response = await login(createRequest());

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
    expect(await response.json()).toEqual({
      authenticated: true,
    });
  });

  // Preserve authentication failures.
  it("should reject invalid credentials", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      Response.json(
        { message: "Invalid credentials" },
        { status: 401 },
      ),
    ));

    const response = await login(createRequest());

    expect(response.status).toBe(401);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  // Prevent cross-origin authentication requests.
  it("should reject untrusted origins", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await login(
      createRequest("https://untrusted.example"),
    );

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Verify session removal.
  it("should clear the session on logout", async () => {
    const response = await logout(createRequest());

    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  // Reject requests without a session.
  it("should reject missing session cookies", async () => {
    const request = new NextRequest(
      "http://localhost:3000/api/auth/me",
    );

    expect((await me(request)).status).toBe(401);
  });

  // Forward the session token to NestJS.
  it("should retrieve the authenticated user", async () => {
    const user = {
      id: "550e8400-e29b-41d4-a716-446655440000",
      role: "OWNER",
    };

    const fetchMock = vi.fn().mockResolvedValue(
      Response.json(user),
    );

    vi.stubGlobal("fetch", fetchMock);

    const request = new NextRequest(
      "http://localhost:3000/api/auth/me",
    );

    request.cookies.set(SESSION_COOKIE, "test-token");

    const response = await me(request);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(user);

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3001/v1/auth/me",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer test-token",
        }),
      }),
    );
  });

  // Reject expired or invalid sessions.
  it("should reject invalid sessions", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({}, { status: 401 }),
      ),
    );

    const request = new NextRequest(
      "http://localhost:3000/api/auth/me",
    );

    request.cookies.set(SESSION_COOKIE, "invalid-token");

    expect((await me(request)).status).toBe(401);
  });
});