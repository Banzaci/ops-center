import {
  type INestApplication,
  VersioningType,
  StandardSchemaValidationPipe,
} from '@nestjs/common';

// Keep application configuration consistent across runtime and E2E tests.
export function configureApp(app: INestApplication): void {
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  // Reject invalid requests before they reach controllers.
  app.useGlobalPipes(new StandardSchemaValidationPipe());
}