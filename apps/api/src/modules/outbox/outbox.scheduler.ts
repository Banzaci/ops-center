import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';

import { OutboxService } from './outbox.service.js';

@Injectable()
export class OutboxScheduler
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(OutboxScheduler.name);

  private timer?: ReturnType<typeof setInterval>;
  private publishing = false;

  constructor(
    private readonly outbox: OutboxService,
  ) {}

  onApplicationBootstrap() {
    // Prevent automatic publishing during tests.
    if (process.env.NODE_ENV === 'test') {
      return;
    }

    this.timer = setInterval(() => {
      void this.tick();
    }, 5000);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  private async tick() {
    // Prevent overlapping publishing cycles.
    if (this.publishing) {
      return;
    }

    this.publishing = true;

    try {
      await this.outbox.publishBatch();
    } catch (error) {
      this.logger.error('Outbox publishing failed', error);
    } finally {
      this.publishing = false;
    }
  }
}