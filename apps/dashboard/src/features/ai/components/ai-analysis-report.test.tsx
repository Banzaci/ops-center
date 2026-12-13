// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  render,
  screen,
} from "@testing-library/react";

import { AiAnalysisReport } from "./ai-analysis-report";
import type { AiAnalysis } from "../ai.types";

const report: AiAnalysis = {
  provider: "ollama",
  context: {
    serviceId: "eb61aeea-297c-43fe-87d6-7f7ad86a0e3c",
    status: "TIMEOUT",
    successRate: 94,
    averageDurationMs: 1745,
    totalChecks: 50,
    failedChecks: 3,
  },
  analysis: {
    summary: "Service timeout detected.",
    recommendations: ["Investigate server performance."],
    evidence: {
      incidentsReviewed: 20,
      openIncidents: 1,
      logsReviewed: 0,
      failedChecksInLogs: 0,
    },
  },
  toolExecutions: {
    getRecentIncidents: {
      status: "completed",
      records: 20,
    },
    getRecentLogs: {
      status: "unavailable",
    },
  },
  analyzedAt: "2026-12-12T11:22:25.959Z",
};

describe("AiAnalysisReport", () => {
  afterEach(cleanup);

  it("should display monitoring context", () => {
    render(<AiAnalysisReport data={report} />);

    expect(screen.getByText("TIMEOUT")).toBeTruthy();
    expect(screen.getByText("94%")).toBeTruthy();
    expect(screen.getByText("50")).toBeTruthy();
  });

  it("should display summary and recommendations", () => {
    render(<AiAnalysisReport data={report} />);

    expect(
      screen.getByText("Service timeout detected."),
    ).toBeTruthy();

    expect(
      screen.getByText("Investigate server performance."),
    ).toBeTruthy();
  });

  it("should display tool execution results", () => {
    render(<AiAnalysisReport data={report} />);

    expect(screen.getByText("Completed")).toBeTruthy();
    expect(screen.getByText("Unavailable")).toBeTruthy();

    expect(
      screen.getByText("20 records retrieved"),
    ).toBeTruthy();
  });

  it("should handle unavailable monitoring statistics", () => {
    render(
      <AiAnalysisReport
        data={{
          ...report,
          context: {
            ...report.context,
            successRate: null,
          },
        }}
      />,
    );

    expect(screen.getByText("N/A")).toBeTruthy();
  });
});
