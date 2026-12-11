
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
import type { AiTools } from '../ai.tools.js';
import type { AnalysisContext } from './ai.provider.js';

import { OllamaAiProvider } from './ollama-ai.provider.js';

const context: AnalysisContext = {
  serviceId: '550e8400-e29b-41d4-a716-446655440000',
  status: 'SUCCESS',
  successRate: 100,
  averageDurationMs: 646,
  totalChecks: 50,
  failedChecks: 0,
};

const analysis = {
  summary: 'The service is operational.',
  recommendations: [
    'Continue monitoring response times.',
  ],
};

// Create an isolated provider without real network requests.
function setup() {
  const config = {
    getOrThrow: vi.fn((key: string) => {
      switch (key) {
        case 'OLLAMA_URL':
          return 'http://127.0.0.1:11434';
        case 'OLLAMA_MODEL':
          return 'qwen3:8b';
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

  const provider = new OllamaAiProvider(
    config as unknown as ConfigService<EnvironmentVariables>,
  );

  const fetchMock = vi.spyOn(globalThis, 'fetch')
    .mockRejectedValue(
      new Error('Unexpected fetch request'),
    );

  return { provider, tools, fetchMock };
}

// Create a structured Ollama response.
function createResponse(content: unknown): Response {
  return Response.json({
    message: {
      role: 'assistant',
      content: JSON.stringify(content),
    },
  });
}

// Allow invalid names and arguments to test runtime validation.
function toolCall(
  name: string,
  args: unknown = {},
) {
  return {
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
    message: {
      role: 'assistant',
      content: '',
      tool_calls: calls,
    },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('OllamaAiProvider', () => {
  it('identifies itself as ollama', () => {
    const { provider } = setup();

    expect(provider.name).toBe('ollama');
  });

  it('sends approved tool definitions to Ollama', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(createResponse(analysis))
      .mockResolvedValueOnce(createResponse(analysis));

    await provider.analyze(context, tools);

    const [url, options] = fetchMock.mock.calls[0]!;

    expect(String(url)).toBe(
      'http://127.0.0.1:11434/api/chat',
    );

    expect(options?.method).toBe('POST');
    expect(options?.redirect).toBe('error');
    expect(options?.signal).toBeInstanceOf(AbortSignal);

    const body = JSON.parse(String(options?.body));

    expect(body).toEqual(
      expect.objectContaining({
        model: 'qwen3:8b',
        stream: false,
        think: false,
        tools: expect.any(Array),
        messages: expect.arrayContaining([
          expect.objectContaining({
            role: 'user',
            content: expect.stringContaining(
              context.serviceId,
            ),
          }),
        ]),
      }),
    );

    expect(
      body.tools.map(
        (tool: { function: { name: string } }) =>
          tool.function.name,
      ),
    ).toEqual([
      'getRecentIncidents',
      'getRecentLogs',
    ]);

    expect(body).not.toHaveProperty('format');
  });

  it('allows analysis without tool calls', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(createResponse(analysis))
      .mockResolvedValueOnce(createResponse(analysis));

    const result = await provider.analyze(
      context,
      tools,
    );

    expect(tools.getRecentIncidents)
      .not.toHaveBeenCalled();

    expect(tools.getRecentLogs)
      .not.toHaveBeenCalled();

    expect(result).toEqual({
      ...analysis,
      evidence: {
        incidentsReviewed: 0,
        openIncidents: 0,
        logsReviewed: null,
        failedChecksInLogs: null,
      },
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('executes only the requested tool', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('getRecentIncidents'),
        ),
      )
      .mockResolvedValueOnce(createResponse(analysis))
      .mockResolvedValueOnce(createResponse(analysis));

    const result = await provider.analyze(
      context,
      tools,
    );

    expect(tools.getRecentIncidents)
      .toHaveBeenCalledTimes(1);

    expect(tools.getRecentLogs)
      .not.toHaveBeenCalled();

    expect(result.evidence).toEqual({
      incidentsReviewed: 1,
      openIncidents: 1,
      logsReviewed: null,
      failedChecksInLogs: null,
    });

    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('executes both tools in one batch', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('getRecentIncidents'),
          toolCall('getRecentLogs'),
        ),
      )
      .mockResolvedValueOnce(createResponse(analysis));

    const result = await provider.analyze(
      context,
      tools,
    );

    expect(result).toEqual({
      ...analysis,
      evidence: {
        incidentsReviewed: 1,
        openIncidents: 1,
        logsReviewed: 1,
        failedChecksInLogs: 1,
      },
    });

    expect(tools.getRecentIncidents)
      .toHaveBeenCalledTimes(1);

    expect(tools.getRecentLogs)
      .toHaveBeenCalledTimes(1);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('supports sequential tool selection', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('getRecentIncidents'),
        ),
      )
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('getRecentLogs'),
        ),
      )
      .mockResolvedValueOnce(createResponse(analysis));

    const result = await provider.analyze(
      context,
      tools,
    );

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

    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('returns tool evidence to Ollama', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('getRecentIncidents'),
        ),
      )
      .mockResolvedValueOnce(createResponse(analysis))
      .mockResolvedValueOnce(createResponse(analysis));

    await provider.analyze(context, tools);

    const body = JSON.parse(
      String(fetchMock.mock.calls[1]![1]?.body),
    );

    expect(body.messages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          role: 'assistant',
          tool_calls: [
            toolCall('getRecentIncidents'),
          ],
        }),
        expect.objectContaining({
          role: 'tool',
          tool_name: 'getRecentIncidents',
          content: expect.stringContaining('TIMEOUT'),
        }),
      ]),
    );
  });

  it('uses structured output only for the final request', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(createResponse(analysis))
      .mockResolvedValueOnce(createResponse(analysis));

    await provider.analyze(context, tools);

    const firstOptions = fetchMock.mock.calls[0]![1];
    const finalOptions = fetchMock.mock.calls[1]![1];

    const body = JSON.parse(
      String(finalOptions?.body),
    );

    expect(body.format).toEqual(
      expect.any(Object),
    );

    expect(body).not.toHaveProperty('tools');

    expect(finalOptions?.signal).toBe(
      firstOptions?.signal,
    );
  });

  it('handles unavailable logs', async () => {
    const { provider, tools, fetchMock } = setup();

    tools.getRecentLogs.mockResolvedValueOnce(null);

    fetchMock
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('getRecentLogs'),
        ),
      )
      .mockResolvedValueOnce(createResponse(analysis))
      .mockResolvedValueOnce(createResponse(analysis));

    const result = await provider.analyze(
      context,
      tools,
    );

    expect(result.evidence).toEqual({
      incidentsReviewed: 0,
      openIncidents: 0,
      logsReviewed: null,
      failedChecksInLogs: null,
    });

    const body = JSON.parse(
      String(fetchMock.mock.calls[1]![1]?.body),
    );

    expect(body.messages).toEqual(
      expect.arrayContaining([
        {
          role: 'tool',
          tool_name: 'getRecentLogs',
          content: 'null',
        },
      ]),
    );
  });

  it('rejects unknown tools before executing the batch', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock.mockResolvedValueOnce(
      createToolResponse(
        toolCall('getRecentIncidents'),
        toolCall('deleteService'),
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
        toolCall('getRecentLogs', {
          projectId: 'another-project',
        }),
      ),
    );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);

    expect(tools.getRecentLogs)
      .not.toHaveBeenCalled();
  });

  it('rejects duplicate tools in the same batch', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock.mockResolvedValueOnce(
      createToolResponse(
        toolCall('getRecentIncidents'),
        toolCall('getRecentIncidents'),
      ),
    );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);

    expect(tools.getRecentIncidents)
      .not.toHaveBeenCalled();
  });

  it('rejects repeated tool calls across rounds', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('getRecentIncidents'),
        ),
      )
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('getRecentIncidents'),
        ),
      );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);

    expect(tools.getRecentIncidents)
      .toHaveBeenCalledTimes(1);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('rejects batches exceeding the tool call limit', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock.mockResolvedValueOnce(
      createToolResponse(
        toolCall('getRecentIncidents'),
        toolCall('getRecentLogs'),
        toolCall('getRecentLogs'),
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

  it('preserves authorization errors from tools', async () => {
    const { provider, tools, fetchMock } = setup();

    tools.getRecentIncidents.mockRejectedValueOnce(
      new ForbiddenException(),
    );

    fetchMock.mockResolvedValueOnce(
      createToolResponse(
        toolCall('getRecentIncidents'),
      ),
    );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects tool calls during final generation', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(createResponse(analysis))
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('getRecentLogs'),
        ),
      );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);

    expect(tools.getRecentLogs)
      .not.toHaveBeenCalled();
  });

  it('rejects unsuccessful HTTP responses', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock.mockResolvedValueOnce(
      new Response(null, { status: 503 }),
    );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('rejects invalid response envelopes', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock.mockResolvedValueOnce(
      Response.json({ invalid: true }),
    );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('rejects malformed analysis JSON', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(createResponse(analysis))
      .mockResolvedValueOnce(
        Response.json({
          message: {
            role: 'assistant',
            content: 'Invalid JSON',
          },
        }),
      );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('rejects invalid analysis structures', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(createResponse(analysis))
      .mockResolvedValueOnce(
        createResponse({
          summary: 'Invalid response',
          recommendations: 'Not an array',
        }),
      );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('handles network failures', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock.mockRejectedValueOnce(
      new Error('Connection refused'),
    );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('handles request timeouts', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock.mockRejectedValueOnce(
      new DOMException(
        'Request timed out',
        'TimeoutError',
      ),
    );

    await expect(
      provider.analyze(context, tools),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('advertises only unused tools in subsequent rounds', async () => {
    const { provider, tools, fetchMock } = setup();

    fetchMock
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('getRecentIncidents'),
        ),
      )
      .mockResolvedValueOnce(
        createToolResponse(
          toolCall('getRecentLogs'),
        ),
      )
      .mockResolvedValueOnce(createResponse(analysis));

    await provider.analyze(context, tools);

    const body = JSON.parse(
      String(fetchMock.mock.calls[1]![1]?.body),
    );

    expect(
      body.tools.map(
        (tool: { function: { name: string } }) =>
          tool.function.name,
      ),
    ).toEqual(['getRecentLogs']);
  });
});
