// @vitest-environment jsdom
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  cleanup,
  render,
  screen,
  fireEvent,
} from "@testing-library/react";

import { RecoveryAction } from "./recovery-action";

const { query, command, mutate, refetch } = vi.hoisted(() => ({
  query: vi.fn(),
  command: vi.fn(),
  mutate: vi.fn(),
  refetch: vi.fn(),
}));

vi.mock("../recovery.hooks", () => ({
  useRecoveryAction: query,
  useRecoveryCommand: command,
}));

describe("RecoveryAction", () => {
  const props = {
    projectId: "project-1",
    incidentId: "incident-1",
    resolved: false,
  };

  beforeEach(() => {
    vi.resetAllMocks();

    query.mockReturnValue({
      isPending: false,
      isError: false,
      isFetching: false,
      refetch,
      data: {
        canManage: true,
        recoveryAction: {
          type: "RECHECK_SERVICE",
          status: "PENDING",
          reason: "Verify service health.",
        },
      },
    });

    command.mockReturnValue({
      mutate,
      isPending: false,
      isError: false,
    });
  });

  afterEach(cleanup);

  function openRecovery() {
    render(<RecoveryAction {...props} />);

    fireEvent.click(
      screen.getByRole("button", { name: "View recovery" }),
    );
  }

  it("should not fetch recovery before opening", () => {
    render(<RecoveryAction {...props} />);

    expect(query).not.toHaveBeenCalled();
  });

  it("should display the recovery action", () => {
    openRecovery();

    expect(
      screen.getByText("Verify service health."),
    ).toBeTruthy();
  });

  it("should submit an approval command", () => {
    openRecovery();

    fireEvent.click(
      screen.getByRole("button", { name: "Approve" }),
    );

    expect(mutate).toHaveBeenCalledWith("approve");
  });

  it("should handle unavailable recovery actions", () => {
    query.mockReturnValue({
      isPending: false,
      data: { recoveryAction: null },
      refetch,
    });

    openRecovery();

    expect(
      screen.getByText("No recovery action available."),
    ).toBeTruthy();
  });

  it("should allow retry after a failed request", () => {
    query.mockReturnValue({
      isPending: false,
      isError: true,
      refetch,
    });

    openRecovery();

    fireEvent.click(
      screen.getByRole("button", { name: "Refresh" }),
    );

    expect(refetch).toHaveBeenCalledOnce();
  });
  it("should hide controls without management permission", () => {
    query.mockReturnValue({
      isPending: false,
      isError: false,
      isFetching: false,
      data: {
        canManage: false,
        recoveryAction: {
          type: "RECHECK_SERVICE",
          status: "PENDING",
          reason: "Verify service health.",
        },
      },
    });

    openRecovery();

    expect(screen.getByText("Verify service health."))
      .toBeTruthy();

    expect(screen.queryByRole("button", { name: "Approve" }))
      .toBeNull();

    expect(screen.queryByRole("button", { name: "Reject" }))
      .toBeNull();
  });
});
