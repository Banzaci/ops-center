import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule, ObserveInstrument } from './app.module.js';
import { EnvironmentVariables } from './config/env.validation.js';
import { configureApp } from './config/app.config.js';
import { ConsoleLogger } from '@nestjs/common';

async function bootstrap() {// TODO ASK, hur hittar projectet routers i modules? Alltså tex login och vart kommer prefix api från? Vad såätts det
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
    logger: new ConsoleLogger({
      json: true,
    }),
  });
  configureApp(app);
  // Provide type-safe access to validated configuration.
  const config = app.get(ConfigService<EnvironmentVariables>);
  // Read the already validated and converted port.
  const port = config.getOrThrow('PORT', { infer: true });
  // Enable graceful shutdown to release database connections.
  app.enableShutdownHooks();
  
  await app.listen(port);
}
await bootstrap();
