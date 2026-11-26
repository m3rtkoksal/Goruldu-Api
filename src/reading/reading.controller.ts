import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { AppKeyGuard } from '../common/app-key.guard.js';
import { RateLimitGuard } from '../common/rate-limit.guard.js';
import { ReadingRequestDto } from './dto/reading-request.dto.js';
import type { ReadingResponse } from './dto/reading-response.dto.js';
import { ReadingService } from './reading.service.js';

@Controller('v1/reading')
@UseGuards(RateLimitGuard, AppKeyGuard)
export class ReadingController {
  constructor(private readonly reading: ReadingService) {}

  @Post()
  @HttpCode(200)
  create(@Body() request: ReadingRequestDto): Promise<ReadingResponse> {
    return this.reading.create(request);
  }
}
