import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiAnalysisRepository } from './ai-analysis.repository.js';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { MonitoringModule } from '../monitoring/monitoring.module.js';
import { IncidentsModule } from '../incidents/incidents.module.js';
import { LogsModule } from '../logs/logs.module.js';
import { BullModule } from '@nestjs/bullmq';
import { AiAnalysisWorker } from './ai-analysis.worker.js';
import { AI_ANALYSIS_QUEUE } from './ai-analysis.constants.js';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';
import { AI_PROVIDER, type AiProvider } from './providers/ai.provider.js';

import { MockAiProvider } from './providers/mock-ai.provider.js';
import { OllamaAiProvider } from './providers/ollama-ai.provider.js';

import type { EnvironmentVariables } from '../../config/env.validation.js';

@Module({
  imports: [
    MonitoringModule,
    IncidentsModule,
    LogsModule,
    PrismaModule,
    BullModule.registerQueue({
      name: AI_ANALYSIS_QUEUE,
    }),
  ],
  controllers: [AiController],
  providers: [
    AiService,
    AiAnalysisRepository,
    MockAiProvider,
    AiAnalysisWorker,
    OllamaAiProvider,
    {
      provide: AI_PROVIDER,
      inject: [
        ConfigService,
        MockAiProvider,
        OllamaAiProvider,
      ],
      // Select the provider using validated environment settings.
      useFactory: (
        config: ConfigService<EnvironmentVariables>,
        mock: MockAiProvider,
        ollama: OllamaAiProvider,
      ): AiProvider => {
        const provider = config.getOrThrow(
          'AI_PROVIDER',
          { infer: true },
        );

        if (provider === 'ollama') {
          config.getOrThrow('OLLAMA_MODEL', { infer: true });

          return ollama;
        }

        return mock;
      },
    },
  ],
})
export class AiModule {}