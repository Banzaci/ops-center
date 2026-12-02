import { INestApplication, VersioningType } from '@nestjs/common';

// Share application configuration between production and E2E tests.
export function configureApp(app: INestApplication): void {
  app.enableVersioning({
    // Expose API versions through predictable URL paths.
    type: VersioningType.URI,
    // Assign version 1 to routes without an explicit version.
    defaultVersion: '1',
  });
}