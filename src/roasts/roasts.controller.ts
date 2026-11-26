import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { AppKeyGuard } from '../common/app-key.guard.js';
import { RateLimitGuard } from '../common/rate-limit.guard.js';
import { RoastRequestDto } from './dto/roast-request.dto.js';
import type { RoastResponse } from './dto/roast-response.dto.js';
import { RoastsService } from './roasts.service.js';

@Controller('v1/roasts')
// Rate limiting runs first so that guessing the app key is throttled too.
@UseGuards(RateLimitGuard, AppKeyGuard)
export class RoastsController {
  constructor(private readonly roastsService: RoastsService) {}

  @Post()
  @HttpCode(200)
  create(@Body() request: RoastRequestDto): Promise<RoastResponse> {
    return this.roastsService.createRoasts(request);
  }
}
