// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  render,
  screen,
  fireEvent,
} from "@testing-library/react";
import { RecoveryControls } from "@/features/recovery/components/recovery-controls";


describe("RecoveryControls", () => {
  afterEach(cleanup);

  const props = {
    disabled: false,
    resolved: false,
  };

  it("should allow approval and rejection", () => {
    const onCommand = vi.fn();

    render(
      <RecoveryControls
        {...props}
        status="PENDING"
        onCommand={onCommand}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(onCommand).toHaveBeenCalledWith("approve");

    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    expect(onCommand).toHaveBeenCalledWith("reject");

    expect(
      screen.queryByRole("button", { name: "Execute" }),
    ).toBeNull();
  });

  it("should allow execution after approval", () => {
    const onCommand = vi.fn();

    render(
      <RecoveryControls
        {...props}
        status="APPROVED"
        onCommand={onCommand}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Execute" }));

    expect(onCommand).toHaveBeenCalledWith("execute");
  });

  it("should prevent execution of resolved incidents", () => {
    const onCommand = vi.fn();

    render(
      <RecoveryControls
        {...props}
        resolved
        status="APPROVED"
        onCommand={onCommand}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Execute" }));

    expect(onCommand).not.toHaveBeenCalled();
  });

  it.each([
    "REJECTED",
    "EXECUTING",
    "SUCCEEDED",
    "FAILED",
  ] as const)("should hide controls for %s", (status) => {
    render(
      <RecoveryControls
        {...props}
        status={status}
        onCommand={vi.fn()}
      />,
    );

    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
