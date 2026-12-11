
import { describe, expect, it } from 'vitest';

import {
  evaluateAnalysis,
  type EvaluationExpectation,
} from './ai-evaluation.js';

import type { AiAnalysis } from '../providers/ai.provider.js';

const analysis: AiAnalysis = {
  summary: 'The service is experiencing timeouts.',
  recommendations: [
    'Investigate server response times.',
  ],
  evidence: {
    incidentsReviewed: 2,
    openIncidents: 1,
    logsReviewed: 5,
    failedChecksInLogs: 3,
  },
};

const expected: EvaluationExpectation = {
  requiredTools: [
    'getRecentIncidents',
    'getRecentLogs',
  ],
  evidence: {
    incidentsReviewed: 2,
    openIncidents: 1,
    logsReviewed: 5,
    failedChecksInLogs: 3,
  },
};

describe('AI Evaluation', () => {
  it('passes when tools and evidence are correct', () => {
    const result = evaluateAnalysis(
      analysis,
      expected.requiredTools,
      expected,
    );

    expect(result.passed).toBe(true);
    expect(result.score).toBe(100);
  });

  it('detects missing required tools', () => {
    const result = evaluateAnalysis(
      analysis,
      ['getRecentIncidents'],
      expected,
    );

    expect(result.passed).toBe(false);

    expect(result.checks).toContainEqual({
      name: 'Required tools',
      passed: false,
    });
  });

  it('detects incorrect evidence counts', () => {
    const result = evaluateAnalysis(
      {
        ...analysis,
        evidence: {
          ...analysis.evidence,
          incidentsReviewed: 999,
        },
      },
      expected.requiredTools,
      expected,
    );

    expect(result.passed).toBe(false);
    expect(result.score).toBeLessThan(100);
  });

  it('supports unavailable logs', () => {
    const evidence = {
      ...expected.evidence,
      logsReviewed: null,
      failedChecksInLogs: null,
    };

    const result = evaluateAnalysis(
      { ...analysis, evidence },
      expected.requiredTools,
      { ...expected, evidence },
    );

    expect(result.passed).toBe(true);
  });

  it('detects missing recommendations', () => {
    const result = evaluateAnalysis(
      {
        ...analysis,
        recommendations: [],
      },
      expected.requiredTools,
      expected,
    );

    expect(result.passed).toBe(false);
  });

  it('rejects evidence from unused tools', () => {
    const result = evaluateAnalysis(
      analysis,
      [],
      {
        ...expected,
        requiredTools: [],
      },
    );

    expect(result.passed).toBe(false);
  });
});
