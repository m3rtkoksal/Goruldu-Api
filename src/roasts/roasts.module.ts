import { Module } from '@nestjs/common';
import { AppKeyGuard } from '../common/app-key.guard.js';
import { RateLimitGuard } from '../common/rate-limit.guard.js';
import { AiRoastGenerator } from './generators/ai.generator.js';
import { TemplateRoastGenerator } from './generators/template.generator.js';
import { RoastsController } from './roasts.controller.js';
import { RoastsService } from './roasts.service.js';

@Module({
  controllers: [RoastsController],
  providers: [
    RoastsService,
    AiRoastGenerator,
    TemplateRoastGenerator,
    AppKeyGuard,
    RateLimitGuard,
  ],
})
export class RoastsModule {}
