import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  DATABASE_URL: z.string().url().regex(/^postgres(ql)?:\/\//),
  PORT: z.coerce.number().int().min(1).max(65535),
  // Require a strong signing secret to protect access tokens.
  JWT_SECRET: z.string().regex(/^[a-f0-9]{64}$/i),
  REDIS_HOST: z.string().trim().min(1).default('127.0.0.1'),
  REDIS_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
  REDIS_PASSWORD: z.string().min(1),
  REDIS_DB: z.coerce.number().int().min(0).default(1),
    LOKI_URL: z.url({
    protocol: /^https?$/,
  }).default('http://127.0.0.1:3110'),
  // Keep automatic monitoring disabled until explicitly enabled.
  MONITORING_AUTOMATION_ENABLED: z.enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  AI_PROVIDER: z.enum([
    'mock',
    'ollama',
    'openai',
  ]).default('mock'),
  OLLAMA_URL: z.url({
    protocol: /^https?$/,
  }).default('http://127.0.0.1:11434'),

  OLLAMA_MODEL: z.string().trim().min(1).optional(),
  OPENAI_API_KEY: z.string().trim().min(1).optional(),
  OPENAI_MODEL: z.string().trim().min(1).optional(),
});

// Derive the TypeScript type to avoid duplicating the schema.
export type EnvironmentVariables = z.infer<typeof envSchema>;

// Validate configuration before startup to prevent runtime failures.
export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  return envSchema.parse(config);
}