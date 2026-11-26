import { Module } from '@nestjs/common';
import { AppKeyGuard } from '../common/app-key.guard.js';
import { RateLimitGuard } from '../common/rate-limit.guard.js';
import { AiRoastGenerator } from '../roasts/generators/ai.generator.js';
import { ReadingController } from './reading.controller.js';
import { ReadingService } from './reading.service.js';

@Module({
  controllers: [ReadingController],
  providers: [ReadingService, AiRoastGenerator, AppKeyGuard, RateLimitGuard],
})
export class ReadingModule {}
