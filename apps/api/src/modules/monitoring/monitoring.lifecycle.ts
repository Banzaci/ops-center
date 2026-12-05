import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { EnvironmentVariables } from '../../config/env.validation.js';
import { MonitoringScheduler } from './monitoring.scheduler.js';
import { MonitoringWorker } from './monitoring.worker.js';

@Injectable()
export class MonitoringLifecycle
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(MonitoringLifecycle.name);

  private timer?: ReturnType<typeof setInterval>;
  private currentSync?: Promise<void>;
  private workerStarted = false;

  constructor(
    private readonly config: ConfigService<EnvironmentVariables>,
    private readonly scheduler: MonitoringScheduler,
    private readonly monitoringWorker: MonitoringWorker,
  ) {}

  // Start monitoring only when explicitly enabled.
  onApplicationBootstrap(): void {
    const enabled = this.config.getOrThrow(
      'MONITORING_AUTOMATION_ENABLED',
      { infer: true },
    );

    const environment = this.config.getOrThrow(
      'NODE_ENV',
      { infer: true },
    );

    if (!enabled || environment === 'test') {
      return;
    }

    const worker = this.monitoringWorker.worker;

    worker.on('error', (error: Error) => {
      this.logger.error(error.message, error.stack);
    });

    this.workerStarted = true;

    void worker.run().catch(() => {
      this.logger.error('Monitoring worker stopped unexpectedly');
    });

    this.synchronize();

    this.timer = setInterval(() => {
      this.synchronize();
    }, 30_000);

    this.logger.log('Monitoring automation started');
  }

  // Prevent overlapping synchronization operations.
  private synchronize(): void {
    if (this.currentSync) {
      return;
    }

    this.currentSync = this.scheduler.synchronize()
      .catch(() => {
        this.logger.error('Monitoring synchronization failed');
      })
      .finally(() => {
        this.currentSync = undefined;
      });
  }

  // Finish active work before shutting down.
  async onModuleDestroy(): Promise<void> {
    clearInterval(this.timer);

    if (this.workerStarted) {
      await this.monitoringWorker.worker.close();
    }

    await this.currentSync;
  }
}