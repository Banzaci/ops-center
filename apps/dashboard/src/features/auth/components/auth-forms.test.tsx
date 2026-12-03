// @vitest-environment jsdom

import type { ReactElement } from "react";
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

import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { RegisterForm } from "@/features/auth/components/register-form";
import { LoginForm } from "@/features/auth/components/login-form";
import { createQueryClient } from "@/lib/query-client";

const { replace } = vi.hoisted(() => ({
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

describe("Authentication forms", () => {
  let queryClient: QueryClient;
  const fetchMock = vi.fn();

  // Isolate the cache and network for each test.
  beforeEach(() => {
    vi.resetAllMocks();
    queryClient = createQueryClient();
    vi.stubGlobal("fetch", fetchMock);
  });

  // Release resources after each test.
  afterEach(() => {
    cleanup();
    queryClient.clear();
    vi.unstubAllGlobals();
  });

  // Render a form with a dedicated QueryClient.
  function renderForm(component: ReactElement) {
    return render(
      <QueryClientProvider client={queryClient}>
        {component}
      </QueryClientProvider>,
    );
  }

  // Simulate entering credentials.
  function fillForm(
    email = "test@example.com",
    password = "ExamplePassword123!",
  ) {
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: email },
    });

    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: password },
    });
  }

  // Prevent invalid registration requests.
  it("should reject invalid registration data", () => {
    renderForm(<RegisterForm />);
    fillForm("invalid", "short");

    fireEvent.click(
      screen.getByRole("button", { name: "Create account" }),
    );

    expect(fetchMock).not.toHaveBeenCalled();

    expect(
      screen.getByLabelText("Email").getAttribute("aria-invalid"),
    ).toBe("true");
  });

  // Display confirmation after successful registration.
  it("should register an account", async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({ role: "OWNER" }, { status: 201 }),
    );

    renderForm(<RegisterForm />);
    fillForm();

    fireEvent.click(
      screen.getByRole("button", { name: "Create account" }),
    );

    expect(
      await screen.findByText(/Account created/),
    ).toBeTruthy();
  });

  // Redirect after successful authentication.
  it("should redirect after login", async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({ authenticated: true }),
    );

    renderForm(<LoginForm />);
    fillForm();

    fireEvent.click(
      screen.getByRole("button", { name: "Sign in" }),
    );

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/dashboard");
    });
  });

  // Display authentication failures without redirecting.
  it("should display invalid credentials", async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json(
        { message: "Invalid credentials" },
        { status: 401 },
      ),
    );

    renderForm(<LoginForm />);
    fillForm();

    fireEvent.click(
      screen.getByRole("button", { name: "Sign in" }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Invalid credentials");

    expect(screen.getByRole("alert").textContent)
      .toBe("Invalid credentials");

    expect(replace).not.toHaveBeenCalled();
  });
});