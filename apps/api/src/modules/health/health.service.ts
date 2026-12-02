import { Injectable } from '@nestjs/common';

@Injectable()
export class HealthService {
  // Report liveness without depending on external systems.
  check() {
    return { status: 'ok' };
  }
}