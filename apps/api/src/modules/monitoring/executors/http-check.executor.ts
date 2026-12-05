import { Injectable, Logger } from '@nestjs/common';
import * as http from 'node:http';
import * as https from 'node:https';
import { isIP } from 'node:net';
import { performance } from 'node:perf_hooks';
import { checkServerIdentity } from 'node:tls';

import { HealthCheckStatus } from '../../../infrastructure/database/generated/prisma/enums.js';

import {
  UrlSecurityService,
  UnsafeMonitoringUrlError,
} from '../security/url-security.service.js';

export class HealthCheckTimeoutError extends Error {}
export class HealthCheckNetworkError extends Error {}

export type HttpCheckResult = {
  status: HealthCheckStatus;
  statusCode: number | null;
  expectedStatusCode: number;
  durationMs: number;
  checkedAt: Date;
};

@Injectable()
export class HttpCheckExecutor {
  private readonly logger = new Logger(HttpCheckExecutor.name);

  constructor(
    private readonly urlSecurity: UrlSecurityService,
  ) {}

  // Execute and classify a health check within a fixed time limit.
  async execute(
    healthCheckUrl: string,
    timeoutMs: number,
    expectedStatusCode: number,
  ): Promise<HttpCheckResult> {
    const startedAt = performance.now();
    const controller = new AbortController();

    let timer: ReturnType<typeof setTimeout> | undefined;
    let statusCode: number | null = null;
    let status: HealthCheckStatus;

    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new HealthCheckTimeoutError('Health check timed out'));
        controller.abort();
      }, timeoutMs);
    });

    try {
      statusCode = await Promise.race([
        this.check(healthCheckUrl, controller.signal),
        timeout,
      ]);

      status =
        statusCode === expectedStatusCode
          ? HealthCheckStatus.SUCCESS
          : HealthCheckStatus.HTTP_STATUS_MISMATCH;
    } catch (error) {
      status = this.classifyError(error);
    } finally {
      clearTimeout(timer);
    }

    return {
      status,
      statusCode,
      expectedStatusCode,
      durationMs: Math.round(performance.now() - startedAt),
      checkedAt: new Date(),
    };
  }

  // Distinguish connection failures from internal errors.
  private classifyError(error: unknown): HealthCheckStatus {
    if (error instanceof UnsafeMonitoringUrlError) {
      return HealthCheckStatus.SECURITY_BLOCKED;
    }

    if (error instanceof HealthCheckTimeoutError) {
      return HealthCheckStatus.TIMEOUT;
    }

    if (error instanceof HealthCheckNetworkError) {
      return HealthCheckStatus.NETWORK_ERROR;
    }

    if (error instanceof Error && 'code' in error) {
      const networkCodes = [
        'ENOTFOUND',
        'EAI_AGAIN',
        'ECONNREFUSED',
        'ECONNRESET',
        'ENETUNREACH',
        'EHOSTUNREACH',
      ];

      if (networkCodes.includes(String(error.code))) {
        return HealthCheckStatus.NETWORK_ERROR;
      }

      if (error.code === 'ETIMEDOUT') {
        return HealthCheckStatus.TIMEOUT;
      }
    }

    this.logger.error('Unexpected health check failure');

    return HealthCheckStatus.INTERNAL_ERROR;
  }

  // Validate the destination before opening a connection.
  private async check(
    healthCheckUrl: string,
    signal: AbortSignal,
  ): Promise<number> {
    const url = this.urlSecurity.validateUrl(healthCheckUrl);

    const addresses =
      await this.urlSecurity.resolveAddresses(url);

    signal.throwIfAborted();

    return this.sendRequest(
      url,
      addresses[0].address,
      signal,
    );
  }

  // Connect directly to the validated IP address.
  private sendRequest(
    url: URL,
    address: string,
    signal: AbortSignal,
  ): Promise<number> {
    return new Promise((resolve, reject) => {
      const hostname = url.hostname.replace(/^\[|\]$/g, '');
      const secure = url.protocol === 'https:';

      const options: https.RequestOptions = {
        hostname: address,
        port: secure ? 443 : 80,
        path: url.pathname + url.search,
        method: 'GET',
        agent: false,
        signal,
        headers: {
          Host: url.host,
          Connection: 'close',
          'User-Agent': 'OpsCenter-Monitoring/1.0',
        },
        ...(secure && {
          rejectUnauthorized: true,
          servername: isIP(hostname) ? '' : hostname,
          checkServerIdentity: (_, cert) =>
            checkServerIdentity(hostname, cert),
        }),
      };

      const request = secure ? https.request : http.request;

      const req = request(options, (response) => {
        const statusCode = response.statusCode;

        response.destroy();

        if (statusCode === undefined) {
          reject(new Error('Missing HTTP status code'));
          return;
        }

        resolve(statusCode);
      });

      req.on('error', (error: NodeJS.ErrnoException) => {
        if (error.code === 'ETIMEDOUT') {
          reject(new HealthCheckTimeoutError('Connection timed out'));
          return;
        }

        reject(
          new HealthCheckNetworkError(
            'HTTP connection failed',
            { cause: error },
          ),
        );
      });

      req.end();
    });
  }
}