// @vitest-environment jsdom

import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { ServiceAnalysis } from "./service-analysis";
import { analyzeService } from "../ai.api";
import type { AiAnalysis } from "../ai.types";

vi.mock("../ai.api", () => ({
  analyzeService: vi.fn(),
}));

const projectId = "550e8400-e29b-41d4-a716-446655440000";
const serviceId = "550e8400-e29b-41d4-a716-446655440001";

const analysis: AiAnalysis = {
  provider: "ollama",
  context: {
    serviceId,
    status: "SUCCESS",
    successRate: 100,
    averageDurationMs: 646,
    totalChecks: 50,
    failedChecks: 0,
  },
  analysis: {
    summary: "The service is operational.",
    recommendations: [
      "Continue monitoring response times.",
    ],
    evidence: {
      incidentsReviewed: 3,
      openIncidents: 1,
      logsReviewed: 50,
      failedChecksInLogs: 2,
    },
  },
  analyzedAt: "2026-12-07T05:00:00.000Z",
  toolExecutions: {
    getRecentIncidents: {
      status: "completed",
      records: 3,
    },
    getRecentLogs: {
      status: "completed",
      records: 50,
    },
  },
};

// Isolate React Query state between component tests.
function renderComponent() {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: {
        retry: false,
        gcTime: Infinity,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ServiceAnalysis
        projectId={projectId}
        serviceId={serviceId}
      />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("ServiceAnalysis", () => {
  it("does not analyze automatically", () => {
    renderComponent();

    expect(
      screen.getByRole("button", {
        name: "Analyze service",
      }),
    ).toBeTruthy();

    expect(analyzeService).not.toHaveBeenCalled();
  });

  it("disables the button while analyzing", async () => {
    let resolveAnalysis!: (value: AiAnalysis) => void;

    vi.mocked(analyzeService).mockImplementationOnce(
      () =>
        new Promise<AiAnalysis>((resolve) => {
          resolveAnalysis = resolve;
        }),
    );

    renderComponent();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Analyze service",
      }),
    );

    const button = await screen.findByRole("button", {
      name: "Analyzing...",
    });

    expect(button.hasAttribute("disabled")).toBe(true);

    expect(analyzeService).toHaveBeenCalledTimes(1);

    resolveAnalysis(analysis);

    await screen.findByText(analysis.analysis.summary);
  });

  it("displays analysis and supporting evidence", async () => {
    vi.mocked(analyzeService).mockResolvedValueOnce(
      analysis,
    );

    renderComponent();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Analyze service",
      }),
    );

    expect(
      await screen.findByText("The service is operational."),
    ).toBeTruthy();

    expect(analyzeService).toHaveBeenCalledWith(
      projectId,
      serviceId,
    );

    expect(
      screen.getByText("Provider: ollama"),
    ).toBeTruthy();

    expect(
      screen.getByText("Continue monitoring response times."),
    ).toBeTruthy();

    expect(screen.getByText("3")).toBeTruthy();
    expect(screen.getByText("1")).toBeTruthy();
    expect(screen.getAllByText("50").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("2")).toBeTruthy();
  });

  it("handles unavailable log evidence", async () => {
    vi.mocked(analyzeService).mockResolvedValueOnce({
      ...analysis,
      toolExecutions: {
        ...analysis.toolExecutions,
        getRecentLogs: {
          status: "unavailable",
        },
      },
      analysis: {
        ...analysis.analysis,
        evidence: {
          ...analysis.analysis.evidence,
          logsReviewed: null,
          failedChecksInLogs: null,
        },
      },
    });

    renderComponent();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Analyze service",
      }),
    );

    expect(
      await screen.findAllByText("N/A"),
    ).toHaveLength(2);
  });

  it("displays an error when analysis fails", async () => {
    vi.mocked(analyzeService).mockRejectedValueOnce(
      new Error("Backend unavailable"),
    );

    renderComponent();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Analyze service",
      }),
    );

    const alert = await screen.findByRole("alert");

    expect(alert.textContent).toContain(
      "Unable to analyze this service.",
    );
  });
});