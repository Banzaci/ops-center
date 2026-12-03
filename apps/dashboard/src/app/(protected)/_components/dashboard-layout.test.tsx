// @vitest-environment jsdom

import {
  render,
  screen,
  cleanup,
} from "@testing-library/react";

import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/app/(protected)/_components/dashboard-sidebar";
import { DashboardHeader } from "@/app/(protected)/_components/dashboard-header";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
}));

vi.mock("@/features/auth/hooks/use-current-user", () => ({
  useCurrentUser: () => ({
    data: { id: "test-user", role: "OWNER" },
    isPending: false,
    isError: false,
  }),
}));

vi.mock("@/features/auth/components/logout-button", () => ({
  LogoutButton: () => <button>Sign out</button>,
}));

describe("Dashboard layout", () => {
  // Simulate desktop media queries.
  beforeEach(() => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }));
  });

  // Clean up rendered components and browser mocks.
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  // Verify dashboard navigation.
  it("should render the sidebar", () => {
    render(
      <SidebarProvider>
        <DashboardSidebar />
      </SidebarProvider>,
    );

    expect(screen.getByText("Dashboard")).toBeTruthy();
    expect(screen.getByText("Projects")).toBeTruthy();
    expect(screen.getByText("Incidents")).toBeTruthy();
  });

  // Verify authenticated user information.
  it("should display the current user role", () => {
    render(
      <SidebarProvider>
        <DashboardHeader />
      </SidebarProvider>,
    );

    expect(screen.getByText("OWNER")).toBeTruthy();
    expect(screen.getByText("Sign out")).toBeTruthy();
  });
});