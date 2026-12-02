import {
  Injectable,
  type OnModuleInit,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';
import type { EnvironmentVariables } from '../../config/env.validation.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  // Use validated configuration to initialize a shared database client.
  constructor(config: ConfigService<EnvironmentVariables>) {
    const adapter = new PrismaPg({
      connectionString: config.getOrThrow('DATABASE_URL', {
        infer: true,
      }),
    });

    super({ adapter });
  }

  // Initialize the database client during module startup.
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  // Release database resources during application shutdown.
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}