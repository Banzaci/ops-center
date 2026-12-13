
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { NextRequest } from "next/server";
import { forwardProtected } from "./backend";

describe("Recovery API proxy", () => {
  const projectId = "11111111-1111-4111-8111-111111111111";
  const incidentId = "22222222-2222-4222-8222-222222222222";

  const path = [
    "projects",
    projectId,
    "incidents",
    incidentId,
    "recovery",
  ];

  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv("API_URL", "http://localhost:3001/v1");
    vi.stubEnv("APP_ORIGIN", "http://localhost:3000");

    fetchMock.mockReset();
    fetchMock.mockImplementation(() =>
      Promise.resolve(Response.json({ success: true })),
    );

    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  function createRequest(method: string) {
    return new NextRequest("http://localhost:3000/api", {
      method,
      headers: {
        origin: "http://localhost:3000",
        "content-type": "application/json",
      },
      ...(method === "POST" ? { body: "{}" } : {}),
    });
  }

  it("should allow GET recovery", async () => {
    const response = await forwardProtected(
      createRequest("GET"),
      path,
      "test-token",
    );

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it.each([
    "approve",
    "reject",
    "execute",
  ])("should allow POST %s", async (command) => {
    const response = await forwardProtected(
      createRequest("POST"),
      [...path, command],
      "test-token",
    );

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("should reject unknown commands", async () => {
    const response = await forwardProtected(
      createRequest("POST"),
      [...path, "restart"],
      "test-token",
    );

    expect(response.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("should reject DELETE recovery", async () => {
    const response = await forwardProtected(
      createRequest("DELETE"),
      path,
      "test-token",
    );

    expect(response.status).toBe(405);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("should reject unauthenticated execution", async () => {
    const response = await forwardProtected(
      createRequest("POST"),
      [...path, "execute"],
    );

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
