import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.validation.js';

// Use fictional credentials to keep tests independent of real secrets.
const validConfig = {
  NODE_ENV: 'development',
  PORT: '3000',
  DATABASE_URL: 'postgresql://test:test@localhost:5436/test',
  JWT_SECRET: '91bc7526d39ff7642f7b58f0cbd9cb9ce4929f1fbebd57d661a7f0adbb11ebd3',
};

describe('validateEnv', () => {
  // Verify that valid configuration is accepted and transformed.
  it('should validate and transform valid environment variables', () => {
    expect(validateEnv(validConfig)).toEqual({
      ...validConfig,
      PORT: 3000,
    });
  });

  // Prevent startup with an unsupported environment.
  it('should reject an invalid environment', () => {
    expect(() =>
      validateEnv({ ...validConfig, NODE_ENV: 'invalid' }),
    ).toThrow();
  });

  // Prevent startup with an invalid port.
  it('should reject an invalid port', () => {
    expect(() =>
      validateEnv({ ...validConfig, PORT: '99999' }),
    ).toThrow();
  });

  // Ensure that the port is mandatory.
  it('should reject a missing port', () => {
    expect(() =>
      validateEnv({ ...validConfig, PORT: undefined }),
    ).toThrow();
  });

  // Ensure that database configuration is mandatory.
  it('should reject a missing database URL', () => {
    expect(() =>
      validateEnv({ ...validConfig, DATABASE_URL: undefined }),
    ).toThrow();
  });

  // Prevent startup with an unsupported database protocol.
  it('should reject an invalid database URL', () => {
    expect(() =>
      validateEnv({
        ...validConfig,
        DATABASE_URL: 'https://localhost',
      }),
    ).toThrow();
  });
});