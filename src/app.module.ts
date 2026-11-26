import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './health/health.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Tests must not pick up a developer's local .env (e.g. a real AI_API_KEY).
      ignoreEnvFile: process.env.NODE_ENV === 'test',
    }),
    HealthModule,
  ],
})
export class AppModule {}
