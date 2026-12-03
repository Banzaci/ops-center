import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  DATABASE_URL: z.string().url().regex(/^postgres(ql)?:\/\//),
  PORT: z.coerce.number().int().min(1).max(65535),
  // Require a strong signing secret to protect access tokens.
  JWT_SECRET: z.string().regex(/^[a-f0-9]{64}$/i),
});

// Derive the TypeScript type to avoid duplicating the schema.
export type EnvironmentVariables = z.infer<typeof envSchema>;

// Validate configuration before startup to prevent runtime failures.
export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  return envSchema.parse(config);
}