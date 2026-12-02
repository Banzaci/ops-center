import { Test, type TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaModule } from '../src/infrastructure/database/prisma.module.js';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';
import { validateEnv } from '../src/config/env.validation.js';

describe('Database integration', () => {
  let module: TestingModule;
  let prisma: PrismaService;

  // Initialize the database module with validated configuration.
  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          validate: validateEnv,
        }),
        PrismaModule,
      ],
    }).compile();

    await module.init();

    prisma = module.get(PrismaService);
  });

  // Release database resources after testing.
  afterAll(async () => {
    await module?.close();
  });

  // Verify that the client can execute a real database query.
  it('should connect to PostgreSQL', async () => {
    const result = await prisma.$queryRaw`SELECT 1 AS value`;

    expect(result).toEqual([{ value: 1 }]);
  });
});