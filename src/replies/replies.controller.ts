import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { AppKeyGuard } from '../common/app-key.guard.js';
import { RateLimitGuard } from '../common/rate-limit.guard.js';
import { ReplyRequestDto } from './dto/reply-request.dto.js';
import type { ReplyResponse } from './dto/reply-response.dto.js';
import { RepliesService } from './replies.service.js';

@Controller('v1/replies')
@UseGuards(RateLimitGuard, AppKeyGuard)
export class RepliesController {
  constructor(private readonly replies: RepliesService) {}

  @Post()
  @HttpCode(200)
  create(@Body() request: ReplyRequestDto): Promise<ReplyResponse> {
    return this.replies.create(request);
  }
}
