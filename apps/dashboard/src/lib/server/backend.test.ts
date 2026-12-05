import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forwardProtected } from "@/lib/server/backend";

const origin = "http://localhost:3001";
const apiUrl = "http://localhost:3000/v1";
const projectId = "11111111-1111-4111-8111-111111111111";
const token = "test-token";

const fetchMock = vi.fn();

describe("Protected BFF", () => {
  // Isolate environment variables and backend requests.
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("API_URL", apiUrl);
    vi.stubEnv("APP_ORIGIN", origin);
    vi.stubGlobal("fetch", fetchMock);
  });

  // Restore the original environment.
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  // Reject requests without an authenticated session.
  it("should reject missing tokens", async () => {
    const response = await forwardProtected(
      new Request(`${origin}/api/projects`),
      ["projects"],
    );

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Block endpoints outside the allowlist.
  it.each([
    ["users"],
    ["auth", "login"],
    ["projects", "invalid-id"],
    ["projects", ".."],
    ["projects", projectId, "unknown"],
  ])("should reject forbidden paths: %j", async (...path) => {
    const response = await forwardProtected(
      new Request(`${origin}/api/projects`),
      path,
      token,
    );

    expect(response.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Reject unsupported HTTP methods.
  it("should reject unsupported methods", async () => {
    const response = await forwardProtected(
      new Request(`${origin}/api/projects`, {
        method: "PUT",
      }),
      ["projects"],
      token,
    );

    expect(response.status).toBe(405);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Prevent cross-origin mutations.
  it("should reject untrusted origins", async () => {
    const response = await forwardProtected(
      new Request(`${origin}/api/projects`, {
        method: "POST",
        headers: { Origin: "https://example.com" },
        body: JSON.stringify({ name: "Roominary" }),
      }),
      ["projects"],
      token,
    );

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Forward authenticated read requests.
  it("should forward GET requests", async () => {
    const projects = [{ id: projectId, name: "Roominary" }];

    fetchMock.mockResolvedValue(Response.json(projects));

    const response = await forwardProtected(
      new Request(`${origin}/api/projects`),
      ["projects"],
      token,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(projects);

    expect(fetchMock).toHaveBeenCalledWith(
      `${apiUrl}/projects`,
      expect.objectContaining({
        method: "GET",
        headers: expect.any(Headers),
        cache: "no-store",
        redirect: "error",
      }),
    );

    const headers = fetchMock.mock.calls[0][1].headers;

    expect(headers.get("Authorization")).toBe(`Bearer ${token}`);
  });

  // Forward validated mutation requests.
  it("should forward POST requests", async () => {
    const data = { name: "Roominary" };

    fetchMock.mockResolvedValue(
      Response.json({ id: projectId, ...data }, { status: 201 }),
    );

    const response = await forwardProtected(
      new Request(`${origin}/api/projects`, {
        method: "POST",
        headers: { Origin: origin },
        body: JSON.stringify(data),
      }),
      ["projects"],
      token,
    );

    expect(response.status).toBe(201);

    expect(fetchMock).toHaveBeenCalledWith(
      `${apiUrl}/projects`,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(data),
      }),
    );
  });

  // Preserve empty responses after deletion.
  it("should handle DELETE responses", async () => {
    fetchMock.mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    const response = await forwardProtected(
      new Request(`${origin}/api/projects/${projectId}`, {
        method: "DELETE",
        headers: { Origin: origin },
      }),
      ["projects", projectId],
      token,
    );

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });

  // Preserve backend authorization errors.
  it("should preserve backend errors", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ message: "Forbidden" }, { status: 403 }),
    );

    const response = await forwardProtected(
      new Request(`${origin}/api/projects`),
      ["projects"],
      token,
    );

    expect(response.status).toBe(403);
  });

  // Handle unavailable backend services.
  it("should handle backend failures", async () => {
    fetchMock.mockRejectedValue(new Error("Connection refused"));

    const response = await forwardProtected(
      new Request(`${origin}/api/projects`),
      ["projects"],
      token,
    );

    expect(response.status).toBe(502);
  });

  describe("Services endpoints", () => {
  const serviceId = "22222222-2222-4222-8222-222222222222";

  const servicesPath = ["projects", projectId, "services"];

  const monitoringPath = [
    ...servicesPath,
    serviceId,
    "monitoring",
  ];

  const monitoring = {
    healthCheckUrl: "https://api.example.com/health",
    intervalSeconds: 60,
    timeoutMs: 5000,
    expectedStatusCode: 200,
    monitoringEnabled: true,
  };

  // Forward authenticated service requests.
  it("should forward GET services", async () => {
    fetchMock.mockResolvedValue(Response.json([]));

    const response = await forwardProtected(
      new Request(`${origin}/api/${servicesPath.join("/")}`),
      servicesPath,
      token,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([]);

    expect(fetchMock).toHaveBeenCalledWith(
      `${apiUrl}/${servicesPath.join("/")}`,
      expect.objectContaining({
        method: "GET",
      }),
    );

    const headers = fetchMock.mock.calls[0][1].headers;

    expect(headers.get("Authorization")).toBe(`Bearer ${token}`);
  });

  // Forward service registration requests.
  it("should forward POST services", async () => {
    const data = { name: "Backend API" };

    fetchMock.mockResolvedValue(
      Response.json({ id: serviceId, ...data }, { status: 201 }),
    );

    const response = await forwardProtected(
      new Request(`${origin}/api/${servicesPath.join("/")}`, {
        method: "POST",
        headers: { Origin: origin },
        body: JSON.stringify(data),
      }),
      servicesPath,
      token,
    );

    expect(response.status).toBe(201);

    expect(fetchMock).toHaveBeenCalledWith(
      `${apiUrl}/${servicesPath.join("/")}`,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(data),
      }),
    );
  });

  // Forward monitoring configuration and request body.
  it("should forward PUT monitoring", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ id: serviceId, ...monitoring }),
    );

    const response = await forwardProtected(
      new Request(`${origin}/api/${monitoringPath.join("/")}`, {
        method: "PUT",
        headers: { Origin: origin },
        body: JSON.stringify(monitoring),
      }),
      monitoringPath,
      token,
    );

    expect(response.status).toBe(200);

    expect(fetchMock).toHaveBeenCalledWith(
      `${apiUrl}/${monitoringPath.join("/")}`,
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify(monitoring),
      }),
    );
  });

  // Reject invalid identifiers and unsupported paths.
  it.each([
    {
      path: ["projects", "invalid-id", "services"],
    },
    {
      path: [...servicesPath, "invalid-id", "monitoring"],
    },
    {
      path: [...servicesPath, serviceId],
    },
    {
      path: [...servicesPath, serviceId, "unknown"],
    },
    {
      path: [...monitoringPath, "extra"],
    },
  ])("should reject forbidden service paths: $path", async ({ path }) => {
    const response = await forwardProtected(
      new Request(`${origin}/api/${path.join("/")}`),
      path,
      token,
    );

    expect(response.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Reject unsupported methods on service endpoints.
  it.each([
    { path: servicesPath, method: "DELETE" },
    { path: servicesPath, method: "PUT" },
    { path: monitoringPath, method: "PATCH" },
    { path: monitoringPath, method: "POST" },
  ])("should reject unsupported method: $method", async ({ path, method }) => {
    const response = await forwardProtected(
      new Request(`${origin}/api/${path.join("/")}`, {
        method,
        headers: { Origin: origin },
      }),
      path,
      token,
    );

    expect(response.status).toBe(405);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Require authentication for all service operations.
  it.each([
    { path: servicesPath, method: "GET" },
    { path: servicesPath, method: "POST" },
    { path: monitoringPath, method: "PUT" },
  ])("should reject unauthenticated $method requests", async ({ path, method }) => {
    const response = await forwardProtected(
      new Request(`${origin}/api/${path.join("/")}`, {
        method,
        headers: { Origin: origin },
      }),
      path,
    );

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Prevent cross-origin monitoring updates.
  it.each([
    { headers: { Origin: "https://example.com" } },
    { headers: {} },
  ])("should reject untrusted monitoring origins", async ({ headers }) => {
    const response = await forwardProtected(
      new Request(`${origin}/api/${monitoringPath.join("/")}`, {
        method: "PUT",
        headers: new Headers(headers as Record<string, string>),
        body: JSON.stringify(monitoring),
      }),
      monitoringPath,
      token,
    );

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Reject malformed JSON before forwarding.
  it("should reject invalid monitoring JSON", async () => {
    const response = await forwardProtected(
      new Request(`${origin}/api/${monitoringPath.join("/")}`, {
        method: "PUT",
        headers: { Origin: origin },
        body: "{invalid-json",
      }),
      monitoringPath,
      token,
    );

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it.each([
  "services/22222222-2222-4222-8222-222222222222/monitoring",
  "incidents",
])("should allow GET requests to %s", async (endpoint) => {
  const path = [
    "projects",
    "11111111-1111-4111-8111-111111111111",
    ...endpoint.split("/"),
  ];

  fetchMock.mockResolvedValueOnce(
    Response.json({ success: true }),
  );

  const response = await forwardProtected(
    new Request(
      `http://localhost:3001/api/${path.join("/")}`,
    ),
    path,
    "test-token",
  );

  expect(response.status).toBe(200);

  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringContaining(path.join("/")),
    expect.objectContaining({ method: "GET" }),
  );
});
});
});