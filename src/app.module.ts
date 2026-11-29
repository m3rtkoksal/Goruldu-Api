import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { readPositiveInt } from './config/env.js';
import { HealthModule } from './health/health.module.js';
import { ReadingModule } from './reading/reading.module.js';
import { RepliesModule } from './replies/replies.module.js';
import { RoastsModule } from './roasts/roasts.module.js';

const ONE_MINUTE_MS = 60_000;
const DEFAULT_RATE_LIMIT_PER_MINUTE = 10;

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Tests must not pick up a developer's local .env (e.g. a real AI_API_KEY).
      ignoreEnvFile: process.env.NODE_ENV === 'test',
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: ONE_MINUTE_MS,
          limit: readPositiveInt(
            config.get<string>('RATE_LIMIT_PER_MINUTE'),
            DEFAULT_RATE_LIMIT_PER_MINUTE,
          ),
        },
      ],
    }),
    HealthModule,
    RoastsModule,
    ReadingModule,
    RepliesModule,
  ],
})
export class AppModule {}
