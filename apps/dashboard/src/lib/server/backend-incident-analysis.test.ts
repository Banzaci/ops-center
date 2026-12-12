import { afterEach, describe, expect, it, vi } from "vitest";
import { forwardProtected } from "./backend";

describe("Incident analysis proxy", () => {
  const projectId = "0d7d19c6-69b2-41fa-8d85-62b7d08e1f81";
  const incidentId = "c9c1dc33-d96c-4232-b463-a0e011b10e17";

  const path = [
    "projects",
    projectId,
    "incidents",
    incidentId,
    "analysis",
  ];

  const url = `http://localhost:3001/api/${path.join("/")}`;

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  // Allow authenticated requests to retrieve reports.
  it("should forward incident analysis requests", async () => {
    vi.stubEnv("API_URL", "http://localhost:3000/v1");

    const report = { incidentId, analysis: null };

    const fetchMock = vi.fn().mockResolvedValue(
      Response.json(report),
    );

    vi.stubGlobal("fetch", fetchMock);

    const response = await forwardProtected(
      new Request(url),
      path,
      "test-token",
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(report);

    expect(fetchMock).toHaveBeenCalledWith(
      `http://localhost:3000/v1/${path.join("/")}`,
      expect.objectContaining({ method: "GET" }),
    );
  });

  // Reject unsupported HTTP methods.
  it("should reject POST requests", async () => {
    const response = await forwardProtected(
      new Request(url, { method: "POST" }),
      path,
      "test-token",
    );

    expect(response.status).toBe(405);
  });

  // Reject requests without authentication.
  it("should require authentication", async () => {
    const response = await forwardProtected(
      new Request(url),
      path,
    );

    expect(response.status).toBe(401);
  });

  // Reject invalid incident identifiers.
  it("should reject invalid incident IDs", async () => {
    const invalidPath = [...path];
    invalidPath[3] = "invalid-id";

    const response = await forwardProtected(
      new Request(url),
      invalidPath,
      "test-token",
    );

    expect(response.status).toBe(404);
  });
});