import { Module } from '@nestjs/common';
import { AppKeyGuard } from '../common/app-key.guard.js';
import { RateLimitGuard } from '../common/rate-limit.guard.js';
import { AiRoastGenerator } from '../roasts/generators/ai.generator.js';
import { RepliesController } from './replies.controller.js';
import { RepliesService } from './replies.service.js';

@Module({
  controllers: [RepliesController],
  providers: [RepliesService, AiRoastGenerator, AppKeyGuard, RateLimitGuard],
})
export class RepliesModule {}
