import {
  Injectable,
  BadGatewayException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';

import type { EnvironmentVariables } from '../../config/env.validation.js';
import { HealthCheckStatus } from '../../infrastructure/database/generated/prisma/enums.js';

const lokiResponseSchema = z.object({
  status: z.literal('success'),
  data: z.object({
    resultType: z.literal('streams'),
    result: z.array(
      z.object({
        values: z.array(
          z.tuple([
            z.string().regex(/^\d{1,19}$/),
            z.string(),
          ]).rest(z.unknown()),
        ),
      }),
    ),
  }),
});

const logSchema = z.object({
  message: z.object({
    event: z.literal('health_check_completed'),
    serviceId: z.uuid(),
    status: z.enum(HealthCheckStatus),
    statusCode: z.number().int().nullable(),
    durationMs: z.number().int().nonnegative(),
  }),
});

@Injectable()
export class LokiClient {
  constructor(
    private readonly config: ConfigService<EnvironmentVariables>,
  ) {}

  // Retrieve validated monitoring logs within a bounded time range.
  async getServiceLogs(serviceId: string) {
    const id = z.uuid().parse(serviceId);

    const url = new URL(
      '/loki/api/v1/query_range',
      this.config.getOrThrow('LOKI_URL', { infer: true }),
    );

    const query =
      '{application="ops-center",service="api",environment="development"}' +
      ' |= "health_check_completed"' +
      ' | json event="message.event", service_id="message.serviceId"' +
      ` | event="health_check_completed" | service_id="${id}"` +
      ' | __error__=""';

    const end = Date.now();

    url.searchParams.set('query', query);
    url.searchParams.set('limit', '100');
    url.searchParams.set('direction', 'backward');
    url.searchParams.set('start',
      String(BigInt(end - 3_600_000) * 1_000_000n),
    );
    url.searchParams.set('end',
      String(BigInt(end) * 1_000_000n),
    );

    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(5000),
        redirect: 'error',
      });

      if (!response.ok) {
        throw new Error('Loki request failed');
      }

      const payload = lokiResponseSchema.parse(
        await response.json(),
      );

      const logs = payload.data.result
        .flatMap((stream) => stream.values)
        .flatMap(([timestamp, line]) => {
          try {
            const result = logSchema.parse(JSON.parse(line));

            if (result.message.serviceId !== id) {
              return [];
            }

            return [{
              timestamp: new Date(
                Number(BigInt(timestamp) / 1_000_000n),
              ).toISOString(),
              ...result.message,
            }];
          } catch {
            return [];
          }
        });

      return logs.sort(
        (a, b) => b.timestamp.localeCompare(a.timestamp),
      ).slice(0, 100);
    } catch {
      throw new BadGatewayException('Log service unavailable');
    }
  }
}