import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  createProjectSchema,
  projectSchema,
} from "@/features/projects/projects.schemas";

import {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
} from "@/features/projects/projects.api";

const project = {
  id: "11111111-1111-4111-8111-111111111111",
  ownerId: "22222222-2222-4222-8222-222222222222",
  name: "Roominary",
  createdAt: "2026-12-03T10:00:00.000Z",
  updatedAt: "2026-12-03T10:00:00.000Z",
};

describe("Project schemas", () => {
  it("should validate a project", () => {
    expect(projectSchema.parse(project)).toEqual(project);
  });

  it("should trim project names", () => {
    expect(
      createProjectSchema.parse({ name: " Roominary " }),
    ).toEqual({ name: "Roominary" });
  });

  it.each(["", "   ", "a".repeat(151)])(
    "should reject invalid project names",
    (name) => {
      expect(
        createProjectSchema.safeParse({ name }).success,
      ).toBe(false);
    },
  );

  it("should reject client-controlled ownership", () => {
    expect(
      createProjectSchema.safeParse({
        name: project.name,
        ownerId: project.ownerId,
      }).success,
    ).toBe(false);
  });
});

describe("Projects API", () => {
  const fetchMock = vi.fn();

  // Isolate API calls from the backend.
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", fetchMock);
  });

  // Restore the original fetch implementation.
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should retrieve projects", async () => {
    fetchMock.mockResolvedValue(Response.json([project]));

    expect(await getProjects()).toEqual([project]);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/projects",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("should retrieve a single project", async () => {
    fetchMock.mockResolvedValue(Response.json(project));

    expect(await getProject(project.id)).toEqual(project);

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/projects/${project.id}`,
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("should create a project", async () => {
    fetchMock.mockResolvedValue(
      Response.json(project, { status: 201 }),
    );

    expect(
      await createProject({ name: project.name }),
    ).toEqual(project);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/projects",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ name: project.name }),
      }),
    );
  });

  it("should update a project", async () => {
    const updated = { ...project, name: "Updated" };

    fetchMock.mockResolvedValue(Response.json(updated));

    expect(
      await updateProject(project.id, { name: "Updated" }),
    ).toEqual(updated);

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/projects/${project.id}`,
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ name: "Updated" }),
      }),
    );
  });

  it("should delete a project", async () => {
    fetchMock.mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    await expect(
      deleteProject(project.id),
    ).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/projects/${project.id}`,
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("should reject invalid backend responses", async () => {
    fetchMock.mockResolvedValue(
      Response.json([{ id: "invalid" }]),
    );

    await expect(getProjects()).rejects.toThrow();
  });
});