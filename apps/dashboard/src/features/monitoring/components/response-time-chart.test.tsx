// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ResponseTimeChart } from "./response-time-chart";
import type { HealthCheckResult } from "@/features/monitoring/monitoring.types";

afterEach(cleanup);

describe("ResponseTimeChart", () => {
  const result: HealthCheckResult = {
    id: "11111111-1111-4111-8111-111111111111",
    serviceId: "22222222-2222-4222-8222-222222222222",
    status: "SUCCESS",
    statusCode: 200,
    expectedStatusCode: 200,
    durationMs: 150,
    checkedAt: "2026-12-05T12:00:00.000Z",
  };

  it("should handle empty history", () => {
    const { container } = render(
      <ResponseTimeChart history={[]} />,
    );

    expect(container.firstChild).toBeNull();
  });

  it("should display results in chronological order", () => {
    const { container } = render(
      <ResponseTimeChart
        history={[
          {
            ...result,
            id: "33333333-3333-4333-8333-333333333333",
            durationMs: 300,
            checkedAt: "2026-12-05T12:01:00.000Z",
          },
          result,
        ]}
      />,
    );

    expect(screen.getByRole("img")).toBeTruthy();

    const points = container.querySelectorAll("circle");

    expect(points).toHaveLength(2);
    expect(points[0].textContent).toContain("150 ms");
    expect(points[1].textContent).toContain("300 ms");
  });
});