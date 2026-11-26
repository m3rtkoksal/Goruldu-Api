import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { readPositiveInt } from './config/env.js';

const DEFAULT_PORT = 5831;

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });
  configureApp(app);
  app.enableShutdownHooks();

  const port = readPositiveInt(
    app.get(ConfigService).get<string>('PORT'),
    DEFAULT_PORT,
  );
  await app.listen(port, '0.0.0.0');
  new Logger('Bootstrap').log(`Listening on 0.0.0.0:${port}`);
}

await bootstrap();
