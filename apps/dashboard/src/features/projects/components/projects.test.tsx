// @vitest-environment jsdom

import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { ProjectList } from "@/features/projects/components/project-list";
import { ProjectForm } from "@/features/projects/components/project-form";
import type { Project } from "@/features/projects/projects.types";

const ownerId = "11111111-1111-4111-8111-111111111111";

const project: Project = {
  id: "22222222-2222-4222-8222-222222222222",
  ownerId,
  name: "Roominary",
  createdAt: "2026-12-03T10:00:00.000Z",
  updatedAt: "2026-12-03T10:00:00.000Z",
};

describe("Projects UI", () => {
  let queryClient: QueryClient;
  let projects: Project[];
  let role: "OWNER" | "WORKER";

  const fetchMock = vi.fn();

  // Initialize an isolated cache and mock backend.
  beforeEach(() => {
    vi.resetAllMocks();

    projects = [{ ...project }];
    role = "OWNER";

    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    fetchMock.mockImplementation(
      async (path: string, options?: RequestInit) => {
        const method = options?.method ?? "GET";

        if (path === "/api/auth/me") {
          return Response.json({
            id: ownerId,
            role,
          });
        }

        if (path === "/api/projects") {
          if (method === "GET") {
            return Response.json(projects);
          }

          if (method === "POST") {
            const created = {
              ...project,
              ...JSON.parse(String(options?.body)),
            };

            projects.push(created);

            return Response.json(created, { status: 201 });
          }
        }

        if (path === `/api/projects/${project.id}`) {
          if (method === "PATCH") {
            const updated = {
              ...project,
              ...JSON.parse(String(options?.body)),
            };

            projects = [updated];

            return Response.json(updated);
          }

          if (method === "DELETE") {
            projects = [];

            return new Response(null, { status: 204 });
          }
        }

        return Response.json(
          { message: "Not found" },
          { status: 404 },
        );
      },
    );

    vi.stubGlobal("fetch", fetchMock);
  });

  // Release test resources.
  afterEach(() => {
    cleanup();
    queryClient.clear();
    vi.unstubAllGlobals();
  });

  // Render components with a real query provider.
  function renderProjects() {
    return render(
      <QueryClientProvider client={queryClient}>
        <ProjectForm />
        <ProjectList />
      </QueryClientProvider>,
    );
  }

  // Verify project rendering.
  it("should display projects", async () => {
    renderProjects();

    expect(
      await screen.findByRole("heading", {
        name: "Roominary",
      }),
    ).toBeTruthy();
  });

  // Verify the empty state.
  it("should display an empty state", async () => {
    projects = [];

    renderProjects();

    expect(
      await screen.findByText("No projects yet"),
    ).toBeTruthy();
  });

  // Verify creation and automatic cache invalidation.
  it("should create a project", async () => {
    projects = [];

    renderProjects();

    await screen.findByText("No projects yet");

    fireEvent.change(
      await screen.findByLabelText("Project name"),
      { target: { value: "New project" } },
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Create project",
      }),
    );

    expect(
      await screen.findByRole("heading", {
        name: "New project",
      }),
    ).toBeTruthy();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/projects",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ name: "New project" }),
      }),
    );
  });

  // Verify project editing.
  it("should update a project", async () => {
    renderProjects();

    fireEvent.click(
      await screen.findByRole("button", { name: "Edit" }),
    );

    fireEvent.change(
      screen.getAllByLabelText("Project name")[1],
      { target: { value: "Updated project" } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Save" }),
    );

    expect(
      await screen.findByRole("heading", {
        name: "Updated project",
      }),
    ).toBeTruthy();
  });

  // Verify confirmed deletion.
  it("should delete a project", async () => {
    renderProjects();

    fireEvent.click(
      await screen.findByRole("button", { name: "Delete" }),
    );

    expect(
      screen.getByText("Delete Roominary?"),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Delete" }),
    );

    expect(
      await screen.findByText("No projects yet"),
    ).toBeTruthy();
  });

  // Verify read-only access for workers.
  it("should hide management actions for workers", async () => {
    role = "WORKER";

    renderProjects();

    await screen.findByRole("heading", {
      name: "Roominary",
    });

    await waitFor(() => {
      expect(
        queryClient.getQueryData(["auth", "me"]),
      ).toMatchObject({ role: "WORKER" });
    });

    expect(
      screen.queryByRole("button", { name: "Edit" }),
    ).toBeNull();

    expect(
      screen.queryByRole("button", { name: "Delete" }),
    ).toBeNull();

    expect(
      screen.queryByRole("button", {
        name: "Create project",
      }),
    ).toBeNull();
  });
});