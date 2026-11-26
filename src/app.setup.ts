import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { readPositiveInt } from './config/env.js';

const JSON_BODY_LIMIT = '32kb';
const DEFAULT_TRUST_PROXY_HOPS = 1;

/**
 * Everything that shapes HTTP behaviour lives here so that the real server and
 * the e2e tests run the exact same pipeline. The app must be created with
 * `bodyParser: false`; CORS is intentionally never enabled (mobile clients only).
 */
export function configureApp(app: NestExpressApplication): void {
  const config = app.get(ConfigService);
  app.set(
    'trust proxy',
    readPositiveInt(
      config.get<string>('TRUST_PROXY_HOPS'),
      DEFAULT_TRUST_PROXY_HOPS,
    ),
  );
  app.use(helmet());
  app.useBodyParser('json', { limit: JSON_BODY_LIMIT });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
