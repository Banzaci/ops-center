
import {
  BadGatewayException,
  ForbiddenException,
} from '@nestjs/common';

import type { ConfigService } from '@nestjs/config';

import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import type { EnvironmentVariables } from '../../../config/env.validation.js';
import type { AnalysisContext } from './ai.provider.js';
import type { AiTools } from '../ai.tools.js';

import { OpenAiProvider } from './openai-ai.provider.js';

const context: AnalysisContext = {
  serviceId: 'service-id',
  status: 'TIMEOUT',
  successRate: 80,
  averageDurationMs: 150,
  totalChecks: 10,
  failedChecks: 2,
};

const analysis = {
  summary: 'The service requires investigation.',
  recommendations: ['Review failed health checks.'],
};

// Isolate the provider from the real OpenAI API.
function setup() {
  const config = {
    getOrThrow: vi.fn((key: string) => {
      switch (key) {
        case 'OPENAI_API_KEY':
          return 'test-api-key';
        case 'OPENAI_MODEL':
          return 'test-model';
        default:
          throw new Error(`Unknown config key: ${key}`);
      }
    }),
  };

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

  const provider = new OpenAiProvider(
    config as unknown as ConfigService<EnvironmentVariables>,
  );

  const fetchMock = vi.spyOn(globalThis, 'fetch')
    .mockRejectedValue(
      new Error('Unexpected fetch request'),
    );

  return { provider, tools, fetchMock };
}

function createResponse(content: unknown): Response {
  return Response.json({
    choices: [
      {
        finish_reason: 'stop',
        message: {
          role: 'assistant',
          content: JSON.stringify(content),
          refusal: null,
        },
      },
    ],
  });
}

function toolCall(
  id: string,
  name: string,
  args = '{}',
) {
  return {
    id,
    type: 'function',
    function: {
      name,
      arguments: args,
    },
  };
}

function createToolResponse(
  ...calls: ReturnType<typeof toolCall>[]
): Response {
  return Response.json({
    choices: [
      {
        finish_reason: 'tool_calls',
        message: {
          role: 'assistant',
          content: null,
          tool_calls: calls,
        },
      },
    ],
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('OpenAiProvider', () => {
  it('identifies itself as openai', () => {
    const { provider } = setup();

    expect(provider.name).toBe('openai');
  });

  it('sends an authenticated OpenAI request', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(createResponse(analysis))
      .mockResolvedValueOnce(createResponse(analysis));

    await provider.analyze(context, tools);

    const [url, options] = fetchMock.mock.calls[0]!;

    expect(String(url)).toBe(
      'https://api.openai.com/v1/chat/completions',
    );

    expect(options?.method).toBe('POST');
    expect(options?.redirect).toBe('error');

    expect(
      new Headers(options?.headers).get('Authorization'),
    ).toBe('Bearer test-api-key');

    expect(JSON.parse(String(options?.body))).toEqual(
      expect.objectContaining({
        model: 'test-model',
        stream: false,
        store: false,
        tool_choice: 'auto',
        tools: expect.any(Array),
      }),
    );
  });

  it('supports analysis without tools', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(createResponse(analysis))
      .mockResolvedValueOnce(createResponse(analysis));

    const result = await provider.analyze(context, tools);

    expect(result.summary).toBe(analysis.summary);

    expect(tools.getRecentIncidents)
      .not.toHaveBeenCalled();

    expect(tools.getRecentLogs)
      .not.toHaveBeenCalled();

    expect(result.evidence.incidentsReviewed).toBe(0);
    expect(result.evidence.logsReviewed).toBeNull();
  });

  it('executes requested tools through AiAgent', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('call_1', 'getRecentIncidents'),
          toolCall('call_2', 'getRecentLogs'),
        ),
      )
      .mockResolvedValueOnce(createResponse(analysis));

    const result = await provider.analyze(context, tools);

    expect(result.evidence).toEqual({
      incidentsReviewed: 1,
      openIncidents: 1,
      logsReviewed: 1,
      failedChecksInLogs: 1,
    });

    expect(tools.getRecentIncidents)
      .toHaveBeenCalledTimes(1);

    expect(tools.getRecentLogs)
      .toHaveBeenCalledTimes(1);
  });

  it('correlates tool results using OpenAI call IDs', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('call_1', 'getRecentIncidents'),
          toolCall('call_2', 'getRecentLogs'),
        ),
      )
      .mockResolvedValueOnce(createResponse(analysis));

    await provider.analyze(context, tools);

    const body = JSON.parse(
      String(fetchMock.mock.calls[1]![1]?.body),
    );

    expect(body.messages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          role: 'tool',
          tool_call_id: 'call_1',
          content: expect.stringContaining('TIMEOUT'),
        }),
        expect.objectContaining({
          role: 'tool',
          tool_call_id: 'call_2',
          content: expect.stringContaining('5000'),
        }),
      ]),
    );
  });

  it('advertises only unused tools', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('call_1', 'getRecentIncidents'),
        ),
      )
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('call_2', 'getRecentLogs'),
        ),
      )
      .mockResolvedValueOnce(createResponse(analysis));

    await provider.analyze(context, tools);

    const body = JSON.parse(
      String(fetchMock.mock.calls[1]![1]?.body),
    );

    expect(body.tools).toHaveLength(1);

    expect(body.tools[0].function.name)
      .toBe('getRecentLogs');
  });

  it('rejects unauthorized tools', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock.mockResolvedValueOnce(
      createToolResponse(
        toolCall('call_1', 'deleteService'),
      ),
    );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);

    expect(tools.getRecentIncidents)
      .not.toHaveBeenCalled();

    expect(tools.getRecentLogs)
      .not.toHaveBeenCalled();
  });

  it('rejects unauthorized tool arguments', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock.mockResolvedValueOnce(
      createToolResponse(
        toolCall(
          'call_1',
          'getRecentLogs',
          '{"projectId":"another-project"}',
        ),
      ),
    );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);

    expect(tools.getRecentLogs)
      .not.toHaveBeenCalled();
  });

  it('rejects malformed tool arguments', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock.mockResolvedValueOnce(
      createToolResponse(
        toolCall(
          'call_1',
          'getRecentLogs',
          'invalid-json',
        ),
      ),
    );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);

    expect(tools.getRecentLogs)
      .not.toHaveBeenCalled();
  });

  it('uses structured output for final analysis', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(createResponse(analysis))
      .mockResolvedValueOnce(createResponse(analysis));

    await provider.analyze(context, tools);

    const body = JSON.parse(
      String(fetchMock.mock.calls[1]![1]?.body),
    );

    expect(body.response_format).toEqual(
      expect.objectContaining({
        type: 'json_schema',
        json_schema: expect.objectContaining({
          strict: true,
        }),
      }),
    );

    expect(body).not.toHaveProperty('tools');
  });

  it('rejects invalid final analysis', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(createResponse(analysis))
      .mockResolvedValueOnce(
        createResponse({
          summary: 'Invalid analysis',
          recommendations: 'Invalid recommendations',
        }),
      );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('preserves authorization errors', async () => {
    const { provider, tools, fetchMock } = setup();

    tools.getRecentLogs.mockRejectedValueOnce(
      new ForbiddenException(),
    );

    fetchMock.mockResolvedValueOnce(
      createToolResponse(
        toolCall('call_1', 'getRecentLogs'),
      ),
    );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('handles unsuccessful HTTP responses', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock.mockResolvedValueOnce(
      new Response(null, { status: 429 }),
    );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('handles network failures', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock.mockRejectedValueOnce(
      new Error('Connection failed'),
    );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('handles model refusals', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock.mockResolvedValueOnce(
      Response.json({
        choices: [
          {
            finish_reason: 'stop',
            message: {
              role: 'assistant',
              content: null,
              refusal: 'Unable to analyze.',
            },
          },
        ],
      }),
    );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });
});
