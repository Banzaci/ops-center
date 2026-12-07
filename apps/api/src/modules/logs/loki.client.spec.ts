import { afterEach, describe, expect, it, vi } from 'vitest';
import { BadGatewayException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';

import { LokiClient } from './loki.client.js';
import type { EnvironmentVariables } from '../../config/env.validation.js';

describe('LokiClient', () => {
  const serviceId = '11111111-1111-4111-8111-111111111111';

  // Create an isolated Loki client with mocked HTTP requests.
  function setup() {
    const fetchMock = vi.fn();

    vi.stubGlobal('fetch', fetchMock);

    const config = {
      getOrThrow: vi.fn().mockReturnValue(
        'http://127.0.0.1:3110',
      ),
    };

    const client = new LokiClient(
      config as unknown as ConfigService<EnvironmentVariables>,
    );

    return { client, fetchMock };
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should return only valid logs for the requested service', async () => {
    const { client, fetchMock } = setup();

    const message = {
      event: 'health_check_completed',
      serviceId,
      status: 'SUCCESS',
      statusCode: 200,
      durationMs: 150,
    };

    fetchMock.mockResolvedValue(
      Response.json({
        status: 'success',
        data: {
          resultType: 'streams',
          result: [{
            values: [
              [
                '1796550000000000000',
                JSON.stringify({ message }),
              ],
              [
                '1796550000000000000',
                'Invalid JSON',
              ],
              [
                '1796550000000000000',
                JSON.stringify({
                  message: {
                    ...message,
                    serviceId: '22222222-2222-4222-8222-222222222222',
                  },
                }),
              ],
            ],
          }],
        },
      }),
    );

    const logs = await client.getServiceLogs(serviceId);

    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject(message);

    const url = fetchMock.mock.calls[0][0] as URL;

    expect(url.searchParams.get('limit')).toBe('100');
    expect(url.searchParams.get('query')).toContain(serviceId);
  });

  it('should handle unavailable Loki', async () => {
    const { client, fetchMock } = setup();

    fetchMock.mockRejectedValue(
      new Error('Connection refused'),
    );

    await expect(client.getServiceLogs(serviceId))
      .rejects.toBeInstanceOf(BadGatewayException);
  });

  it('should reject invalid Loki responses', async () => {
    const { client, fetchMock } = setup();

    fetchMock.mockResolvedValue(Response.json({}));

    await expect(client.getServiceLogs(serviceId))
      .rejects.toBeInstanceOf(BadGatewayException);
  });
});