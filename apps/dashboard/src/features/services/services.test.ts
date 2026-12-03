import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createServiceSchema,
  updateMonitoringSchema,
  serviceSchema,
} from "@/features/services/services.schemas";

import {
  getServices,
  createService,
  updateMonitoring,
} from "@/features/services/services.api";

const projectId = "550e8400-e29b-41d4-a716-446655440000";
const serviceId = "550e8400-e29b-41d4-a716-446655440001";

const monitoring = {
  healthCheckUrl: "https://api.example.com/health",
  intervalSeconds: 60,
  timeoutMs: 5000,
  expectedStatusCode: 200,
  monitoringEnabled: true,
};

const service = {
  id: serviceId,
  projectId,
  name: "Backend API",
  type: "HTTP",
  ...monitoring,
  createdAt: "2026-12-03T10:00:00.000Z",
  updatedAt: "2026-12-03T10:00:00.000Z",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Services schemas", () => {
  it("accepts a valid service", () => {
    expect(serviceSchema.safeParse(service).success).toBe(true);
  });

  it("rejects an invalid service type", () => {
    expect(
      serviceSchema.safeParse({
        ...service,
        type: "INVALID",
      }).success,
    ).toBe(false);
  });

  it("trims service names", () => {
    expect(
      createServiceSchema.parse({ name: " Backend API " }),
    ).toEqual({ name: "Backend API" });
  });

  it("rejects empty service names", () => {
    expect(
      createServiceSchema.safeParse({ name: " " }).success,
    ).toBe(false);
  });

  it("rejects unexpected request properties", () => {
    expect(
      createServiceSchema.safeParse({
        name: "Backend API",
        projectId,
      }).success,
    ).toBe(false);
  });

  it("accepts valid monitoring settings", () => {
    expect(
      updateMonitoringSchema.safeParse(monitoring).success,
    ).toBe(true);
  });

  it.each([
    { healthCheckUrl: "invalid-url" },
    { healthCheckUrl: "ftp://example.com" },
    { intervalSeconds: 5 },
    { intervalSeconds: 3601 },
    { timeoutMs: 50 },
    { timeoutMs: 30001 },
    { expectedStatusCode: 199 },
    { expectedStatusCode: 600 },
  ])("rejects invalid monitoring settings: %j", (input) => {
    expect(
      updateMonitoringSchema.safeParse({
        ...monitoring,
        ...input,
      }).success,
    ).toBe(false);
  });

  it.each([10000, 15000])(
    "rejects timeout %i when the interval is 10 seconds",
    (timeoutMs) => {
      expect(
        updateMonitoringSchema.safeParse({
          ...monitoring,
          intervalSeconds: 10,
          timeoutMs,
        }).success,
      ).toBe(false);
    },
  );
});

describe("Services API", () => {
  it("retrieves project services", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json([service]),
    );

    vi.stubGlobal("fetch", fetchMock);

    expect(await getServices(projectId)).toEqual([service]);

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/projects/${projectId}/services`,
      expect.any(Object),
    );
  });

  it("registers a service", async () => {
    const input = { name: "Backend API" };

    const createdService = {
      ...service,
      type: "OTHER",
      healthCheckUrl: null,
      monitoringEnabled: false,
    };

    const fetchMock = vi.fn().mockResolvedValue(
      Response.json(createdService, { status: 201 }),
    );

    vi.stubGlobal("fetch", fetchMock);

    expect(await createService(projectId, input))
      .toEqual(createdService);

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/projects/${projectId}/services`,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(input),
      }),
    );
  });

  it("updates monitoring settings", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json(service),
    );

    vi.stubGlobal("fetch", fetchMock);

    expect(
      await updateMonitoring(projectId, serviceId, monitoring),
    ).toEqual(service);

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/projects/${projectId}/services/${serviceId}/monitoring`,
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify(monitoring),
      }),
    );
  });

  it("rejects malformed API responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json([{ name: "Invalid service" }]),
      ),
    );

    await expect(getServices(projectId)).rejects.toThrow();
  });

  it("rejects unsuccessful API responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          { message: "Project not found" },
          { status: 404 },
        ),
      ),
    );

    await expect(getServices(projectId)).rejects.toThrow(
      "Project not found",
    );
  });
});