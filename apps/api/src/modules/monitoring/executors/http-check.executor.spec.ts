import { EventEmitter } from 'node:events';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { HttpCheckExecutor } from './http-check.executor.js';

import {
  UrlSecurityService,
  UnsafeMonitoringUrlError,
} from '../security/url-security.service.js';

import { HealthCheckStatus } from '../../../infrastructure/database/generated/prisma/enums.js';

const { httpMock, httpsMock } = vi.hoisted(() => ({
  httpMock: vi.fn(),
  httpsMock: vi.fn(),
}));

vi.mock('node:http', async (importOriginal) => ({
  ...await importOriginal<typeof import('node:http')>(),
  request: httpMock,
}));

vi.mock('node:https', async (importOriginal) => ({
  ...await importOriginal<typeof import('node:https')>(),
  request: httpsMock,
}));

describe('HttpCheckExecutor', () => {
  const security = new UrlSecurityService();
  const executor = new HttpCheckExecutor(security);

  const resolveAddresses = vi.spyOn(
    security,
    'resolveAddresses',
  );

  const url = 'https://example.com/health';
  const address = '8.8.8.8';

  beforeEach(() => {
    httpMock.mockReset();
    httpsMock.mockReset();

    resolveAddresses.mockReset();
    resolveAddresses.mockResolvedValue([
      { address, family: 4 },
    ]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // Simulate an HTTP response without a network connection.
  function mockResponse(
    statusCode: number,
    requestMock = httpsMock,
  ) {
    const destroy = vi.fn();

    requestMock.mockImplementation((_options, callback) => {
      const request = new EventEmitter();

      return Object.assign(request, {
        end: () => callback({ statusCode, destroy }),
      });
    });

    return destroy;
  }

  // Classify successful and unexpected HTTP responses.
  it.each([
    { code: 200, status: HealthCheckStatus.SUCCESS },
    { code: 503, status: HealthCheckStatus.HTTP_STATUS_MISMATCH },
    { code: 302, status: HealthCheckStatus.HTTP_STATUS_MISMATCH },
  ])('should classify HTTP $code', async ({ code, status }) => {
    const destroy = mockResponse(code);

    const result = await executor.execute(url, 5000, 200);

    expect(result).toMatchObject({
      status,
      statusCode: code,
      expectedStatusCode: 200,
    });

    expect(result.durationMs).toBeGreaterThanOrEqual(0);
    expect(result.checkedAt).toBeInstanceOf(Date);

    expect(destroy).toHaveBeenCalledOnce();

    // Ensure redirects are not followed.
    expect(httpsMock).toHaveBeenCalledOnce();
    expect(httpMock).not.toHaveBeenCalled();
  });

  // Connect only to the previously validated IP address.
  it('should use the validated IP address', async () => {
    mockResponse(200);

    await executor.execute(url, 5000, 200);

    expect(httpsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        hostname: address,
        port: 443,
        path: '/health',
        method: 'GET',
        servername: 'example.com',
        rejectUnauthorized: true,
        agent: false,
        checkServerIdentity: expect.any(Function),
        headers: expect.objectContaining({
          Host: 'example.com',
        }),
      }),
      expect.any(Function),
    );
  });

  // Support standard HTTP connections.
  it('should support HTTP', async () => {
    mockResponse(200, httpMock);

    const result = await executor.execute(
      'http://example.com/health',
      5000,
      200,
    );

    expect(result.status).toBe(HealthCheckStatus.SUCCESS);

    expect(httpMock).toHaveBeenCalledWith(
      expect.objectContaining({
        hostname: address,
        port: 80,
      }),
      expect.any(Function),
    );

    expect(httpsMock).not.toHaveBeenCalled();
  });

  // Prevent connections to unsupported URLs.
  it('should block unsafe URLs', async () => {
    const result = await executor.execute(
      'ftp://example.com',
      5000,
      200,
    );

    expect(result.status).toBe(
      HealthCheckStatus.SECURITY_BLOCKED,
    );

    expect(resolveAddresses).not.toHaveBeenCalled();
    expect(httpMock).not.toHaveBeenCalled();
    expect(httpsMock).not.toHaveBeenCalled();
  });

  // Prevent connections to rejected IP addresses.
  it('should block unsafe DNS results', async () => {
    resolveAddresses.mockRejectedValue(
      new UnsafeMonitoringUrlError('Unsafe address'),
    );

    const result = await executor.execute(url, 5000, 200);

    expect(result.status).toBe(
      HealthCheckStatus.SECURITY_BLOCKED,
    );

    expect(httpMock).not.toHaveBeenCalled();
    expect(httpsMock).not.toHaveBeenCalled();
  });

  // Classify failed DNS lookups.
  it('should handle DNS failures', async () => {
    resolveAddresses.mockRejectedValue(
      Object.assign(new Error('DNS lookup failed'), {
        code: 'ENOTFOUND',
      }),
    );

    const result = await executor.execute(url, 5000, 200);

    expect(result.status).toBe(
      HealthCheckStatus.NETWORK_ERROR,
    );

    expect(httpsMock).not.toHaveBeenCalled();
  });

  // Classify failed HTTP connections.
  it('should handle connection failures', async () => {
    httpsMock.mockImplementation(() => {
      const request = new EventEmitter();

      return Object.assign(request, {
        end: () => request.emit(
          'error',
          Object.assign(new Error('Connection refused'), {
            code: 'ECONNREFUSED',
          }),
        ),
      });
    });

    const result = await executor.execute(url, 5000, 200);

    expect(result.status).toBe(
      HealthCheckStatus.NETWORK_ERROR,
    );

    expect(result.statusCode).toBeNull();
  });

  // Abort a request when the time limit is reached.
  it('should abort timed-out requests', async () => {
    vi.useFakeTimers();

    httpsMock.mockImplementation(() =>
      Object.assign(new EventEmitter(), {
        end: vi.fn(),
      }),
    );

    const pending = executor.execute(url, 5000, 200);

    await vi.advanceTimersByTimeAsync(5000);

    const result = await pending;

    expect(result.status).toBe(HealthCheckStatus.TIMEOUT);
    expect(result.statusCode).toBeNull();

    expect(httpsMock).toHaveBeenCalledOnce();

    const options = httpsMock.mock.calls[0][0];

    expect(options.signal.aborted).toBe(true);
  });

  // Prevent a late DNS response from starting a connection.
  it('should prevent connections after DNS timeout', async () => {
    vi.useFakeTimers();

    resolveAddresses.mockImplementation(
      () => new Promise((resolve) => {
        setTimeout(() => {
          resolve([{ address, family: 4 }]);
        }, 6000);
      }),
    );

    const pending = executor.execute(url, 5000, 200);

    await vi.advanceTimersByTimeAsync(5000);

    expect((await pending).status).toBe(
      HealthCheckStatus.TIMEOUT,
    );

    await vi.advanceTimersByTimeAsync(1000);

    expect(httpMock).not.toHaveBeenCalled();
    expect(httpsMock).not.toHaveBeenCalled();
  });
});