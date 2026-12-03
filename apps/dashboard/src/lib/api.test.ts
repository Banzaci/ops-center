import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "./api";

describe("API client", () => {
  // Restore global dependencies after each test.
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // Verify successful GET requests.
  it("should retrieve data", async () => {
    const data = [{ id: "1", name: "Test" }];

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json(data)),
    );

    expect(await api.get("/projects")).toEqual(data);
  });

  // Verify request serialization.
  it("should send JSON data", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({ id: "1" }),
    );

    vi.stubGlobal("fetch", fetchMock);

    await api.post("/projects", { name: "Test" });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/projects",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ name: "Test" }),
      }),
    );
  });

  // Preserve HTTP errors for React Query.
  it("should handle unauthorized requests", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          { message: "Unauthorized" },
          { status: 401 },
        ),
      ),
    );

    await expect(api.get("/projects")).rejects.toMatchObject({
      status: 401,
      message: "Unauthorized",
    });
  });

  // Support responses without content.
  it("should handle empty responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(null, { status: 204 }),
      ),
    );

    expect(await api.delete("/projects/1")).toBeUndefined();
  });
});