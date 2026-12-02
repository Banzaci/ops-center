import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service.js';

@Controller('health')
export class HealthController {
  // Inject the service to separate HTTP handling from application logic.
  constructor(private readonly healthService: HealthService) {}

  // Allow monitoring systems to verify application liveness.
  @Get()
  check() {
    return this.healthService.check();
  }
}