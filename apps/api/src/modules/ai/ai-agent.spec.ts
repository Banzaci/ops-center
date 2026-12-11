
import {
  BadGatewayException,
  ForbiddenException,
} from '@nestjs/common';

import { describe, expect, it, vi } from 'vitest';

import type { AiTools } from './ai.tools.js';
import { AiAgent, AiAgentAdapter } from './ai-agent.js';

const analysis = {
  summary: 'The service requires investigation.',
  recommendations: ['Review failed health checks.'],
};

function call(name: string, args: unknown = {}) {
  return {
    name,
    arguments: args,
  };
}

// Test the agent independently of any AI provider.
function setup() {
  const agent = new AiAgent();

  const tools = {
    getRecentIncidents: vi.fn<
      AiTools['getRecentIncidents']
    >().mockResolvedValue([
      {
        lastStatus: 'TIMEOUT',
        failureCount: 2,
        openedAt: new Date('2026-12-01T10:00:00Z'),
        resolvedAt: null,
      },
    ]),

    getRecentLogs: vi.fn<
      AiTools['getRecentLogs']
    >().mockResolvedValue([
      {
        timestamp: '2026-12-01T10:00:00Z',
        status: 'TIMEOUT',
        statusCode: null,
        durationMs: 5000,
      },
    ]),
  } satisfies AiTools;

  const adapter = {
    selectTools: vi.fn<
      AiAgentAdapter['selectTools']
    >().mockResolvedValue([]),

    addToolResults: vi.fn<
      AiAgentAdapter['addToolResults']
    >(),

    generateAnalysis: vi.fn<
      AiAgentAdapter['generateAnalysis']
    >().mockResolvedValue(analysis),
  } satisfies AiAgentAdapter;

  return { agent, tools, adapter };
}

describe('AiAgent', () => {
  it('supports analysis without tools', async () => {
    const { agent, tools, adapter } = setup();

    const result = await agent.run(tools, adapter);

    expect(result).toEqual({
      ...analysis,
      evidence: {
        incidentsReviewed: 0,
        openIncidents: 0,
        logsReviewed: null,
        failedChecksInLogs: null,
      },
    });

    expect(tools.getRecentIncidents)
      .not.toHaveBeenCalled();

    expect(tools.getRecentLogs)
      .not.toHaveBeenCalled();

    expect(adapter.generateAnalysis)
      .toHaveBeenCalledTimes(1);
  });

  it('executes only the selected tool', async () => {
    const { agent, tools, adapter } = setup();

    adapter.selectTools.mockResolvedValueOnce([
      call('getRecentLogs'),
    ]);

    const result = await agent.run(tools, adapter);

    expect(tools.getRecentIncidents)
      .not.toHaveBeenCalled();

    expect(tools.getRecentLogs)
      .toHaveBeenCalledTimes(1);

    expect(result.evidence.logsReviewed).toBe(1);
    expect(result.evidence.failedChecksInLogs).toBe(1);
  });

  it('executes both tools in one batch', async () => {
    const { agent, tools, adapter } = setup();

    adapter.selectTools.mockResolvedValueOnce([
      call('getRecentIncidents'),
      call('getRecentLogs'),
    ]);

    const result = await agent.run(tools, adapter);

    expect(result.evidence).toEqual({
      incidentsReviewed: 1,
      openIncidents: 1,
      logsReviewed: 1,
      failedChecksInLogs: 1,
    });

    expect(adapter.selectTools)
      .toHaveBeenCalledTimes(1);

    expect(adapter.addToolResults)
      .toHaveBeenCalledTimes(1);
  });

  it('supports sequential tool selection', async () => {
    const { agent, tools, adapter } = setup();

    adapter.selectTools
      .mockResolvedValueOnce([
        call('getRecentIncidents'),
      ])
      .mockResolvedValueOnce([
        call('getRecentLogs'),
      ]);

    await agent.run(tools, adapter);

    expect(adapter.selectTools)
      .toHaveBeenNthCalledWith(1, [
        'getRecentIncidents',
        'getRecentLogs',
      ]);

    expect(adapter.selectTools)
      .toHaveBeenNthCalledWith(2, [
        'getRecentLogs',
      ]);

    expect(adapter.selectTools)
      .toHaveBeenCalledTimes(2);

    expect(tools.getRecentIncidents)
      .toHaveBeenCalledTimes(1);

    expect(tools.getRecentLogs)
      .toHaveBeenCalledTimes(1);
  });

  it('returns tool evidence to the adapter', async () => {
    const { agent, tools, adapter } = setup();

    adapter.selectTools.mockResolvedValueOnce([
      call('getRecentIncidents'),
    ]);

    await agent.run(tools, adapter);

    expect(adapter.addToolResults)
      .toHaveBeenCalledWith([
        {
          name: 'getRecentIncidents',
          data: expect.arrayContaining([
            expect.objectContaining({
              lastStatus: 'TIMEOUT',
              failureCount: 2,
            }),
          ]),
        },
      ]);
  });

  it('handles unavailable logs', async () => {
    const { agent, tools, adapter } = setup();

    tools.getRecentLogs.mockResolvedValueOnce(null);

    adapter.selectTools.mockResolvedValueOnce([
      call('getRecentLogs'),
    ]);

    const result = await agent.run(tools, adapter);

    expect(result.evidence.logsReviewed).toBeNull();

    expect(result.evidence.failedChecksInLogs)
      .toBeNull();

    expect(adapter.addToolResults)
      .toHaveBeenCalledWith([
        {
          name: 'getRecentLogs',
          data: null,
        },
      ]);
  });

  it('rejects unknown tools before executing the batch', async () => {
    const { agent, tools, adapter } = setup();

    adapter.selectTools.mockResolvedValueOnce([
      call('getRecentIncidents'),
      call('deleteService'),
    ]);

    await expect(
      agent.run(tools, adapter),
    ).rejects.toBeInstanceOf(BadGatewayException);

    expect(tools.getRecentIncidents)
      .not.toHaveBeenCalled();
  });

  it('rejects unauthorized arguments', async () => {
    const { agent, tools, adapter } = setup();

    adapter.selectTools.mockResolvedValueOnce([
      call('getRecentLogs', {
        projectId: 'another-project',
      }),
    ]);

    await expect(
      agent.run(tools, adapter),
    ).rejects.toBeInstanceOf(BadGatewayException);

    expect(tools.getRecentLogs)
      .not.toHaveBeenCalled();
  });

  it('rejects duplicate tools in the same batch', async () => {
    const { agent, tools, adapter } = setup();

    adapter.selectTools.mockResolvedValueOnce([
      call('getRecentIncidents'),
      call('getRecentIncidents'),
    ]);

    await expect(
      agent.run(tools, adapter),
    ).rejects.toBeInstanceOf(BadGatewayException);

    expect(tools.getRecentIncidents)
      .not.toHaveBeenCalled();
  });

  it('rejects repeated calls across rounds', async () => {
    const { agent, tools, adapter } = setup();

    adapter.selectTools
      .mockResolvedValueOnce([
        call('getRecentIncidents'),
      ])
      .mockResolvedValueOnce([
        call('getRecentIncidents'),
      ]);

    await expect(
      agent.run(tools, adapter),
    ).rejects.toBeInstanceOf(BadGatewayException);

    expect(tools.getRecentIncidents)
      .toHaveBeenCalledTimes(1);
  });

  it('rejects calls exceeding the tool limit', async () => {
    const { agent, tools, adapter } = setup();

    adapter.selectTools.mockResolvedValueOnce([
      call('getRecentIncidents'),
      call('getRecentLogs'),
      call('getRecentLogs'),
    ]);

    await expect(
      agent.run(tools, adapter),
    ).rejects.toBeInstanceOf(BadGatewayException);

    expect(tools.getRecentIncidents)
      .not.toHaveBeenCalled();

    expect(tools.getRecentLogs)
      .not.toHaveBeenCalled();
  });

  it('preserves authorization errors', async () => {
    const { agent, tools, adapter } = setup();

    tools.getRecentIncidents.mockRejectedValueOnce(
      new ForbiddenException(),
    );

    adapter.selectTools.mockResolvedValueOnce([
      call('getRecentIncidents'),
    ]);

    await expect(
      agent.run(tools, adapter),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(adapter.generateAnalysis)
      .not.toHaveBeenCalled();
  });

  it('rejects invalid analysis structures', async () => {
    const { agent, tools, adapter } = setup();

    adapter.generateAnalysis.mockResolvedValueOnce({
      summary: 'Invalid analysis',
      recommendations: 'Not an array',
    });

    await expect(
      agent.run(tools, adapter),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('calculates evidence independently of the model', async () => {
    const { agent, tools, adapter } = setup();

    adapter.generateAnalysis.mockResolvedValueOnce({
      ...analysis,
      evidence: {
        incidentsReviewed: 999,
        openIncidents: 999,
        logsReviewed: 999,
        failedChecksInLogs: 999,
      },
    });

    const result = await agent.run(tools, adapter);

    expect(result.evidence).toEqual({
      incidentsReviewed: 0,
      openIncidents: 0,
      logsReviewed: null,
      failedChecksInLogs: null,
    });
  });
});
