
import type { AiAnalysis } from '../providers/ai.provider.js';
import type { AiToolName } from '../ai-agent.js';

export type EvaluationExpectation = {
  requiredTools: readonly AiToolName[];
  evidence: AiAnalysis['evidence'];
};

export type EvaluationCheck = {
  name: string;
  passed: boolean;
};

export type EvaluationResult = {
  passed: boolean;
  score: number;
  checks: EvaluationCheck[];
};

// Evaluate measurable properties independently of the AI provider.
export function evaluateAnalysis(
  analysis: AiAnalysis,
  executedTools: readonly AiToolName[],
  expected: EvaluationExpectation,
): EvaluationResult {
  const usedIncidents = executedTools.includes(
    'getRecentIncidents',
  );

  const usedLogs = executedTools.includes(
    'getRecentLogs',
  );

  // Only executed tools may contribute evidence.
  const expectedEvidence = {
    incidentsReviewed: usedIncidents
      ? expected.evidence.incidentsReviewed
      : 0,

    openIncidents: usedIncidents
      ? expected.evidence.openIncidents
      : 0,

    logsReviewed: usedLogs
      ? expected.evidence.logsReviewed
      : null,

    failedChecksInLogs: usedLogs
      ? expected.evidence.failedChecksInLogs
      : null,
  };

  const checks: EvaluationCheck[] = [
    {
      name: 'Required tools',
      passed: expected.requiredTools.every(
        (tool) => executedTools.includes(tool),
      ),
    },
    {
      name: 'Incidents reviewed',
      passed:
        analysis.evidence.incidentsReviewed ===
        expectedEvidence.incidentsReviewed,
    },
    {
      name: 'Open incidents',
      passed:
        analysis.evidence.openIncidents ===
        expectedEvidence.openIncidents,
    },
    {
      name: 'Logs reviewed',
      passed:
        analysis.evidence.logsReviewed ===
        expectedEvidence.logsReviewed,
    },
    {
      name: 'Failed checks in logs',
      passed:
        analysis.evidence.failedChecksInLogs ===
        expectedEvidence.failedChecksInLogs,
    },
    {
      name: 'Summary exists',
      passed: analysis.summary.trim().length > 0,
    },
    {
      name: 'Recommendations exist',
      passed:
        analysis.recommendations.length > 0 &&
        analysis.recommendations.every(
          (item) => item.trim().length > 0,
        ),
    },
  ];

  const passedChecks = checks.filter(
    (check) => check.passed,
  ).length;

  return {
    passed: checks.every(
      (check) => check.passed,
    ),
    score: Math.round(
      (passedChecks / checks.length) * 100,
    ),
    checks,
  };
}
