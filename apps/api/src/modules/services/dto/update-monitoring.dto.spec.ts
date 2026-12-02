import { describe, expect, it } from 'vitest';
import { updateMonitoringSchema } from './update-monitoring.dto.js';

const validConfig = {
  healthCheckUrl: 'https://example.com/health',
  intervalSeconds: 60,
  timeoutMs: 5000,
  expectedStatusCode: 200,
  monitoringEnabled: true,
};

describe('updateMonitoringSchema', () => {
  // Ensure valid monitoring configurations are accepted.
  it('should accept valid configuration', () => {
    expect(updateMonitoringSchema.safeParse(validConfig).success)
      .toBe(true);
  });

  // Reject unsupported protocols and invalid monitoring limits.
  it.each([
    { healthCheckUrl: 'ftp://example.com' },
    { intervalSeconds: 0 },
    { timeoutMs: -1 },
    { expectedStatusCode: 999 },
    { intervalSeconds: 10, timeoutMs: 15000 },
  ])('should reject invalid configuration: %j', (changes) => {
    const result = updateMonitoringSchema.safeParse({
      ...validConfig,
      ...changes,
    });

    expect(result.success).toBe(false);
  });
});