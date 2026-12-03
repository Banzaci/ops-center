import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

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
});