import { Injectable, Logger } from '@nestjs/common';
import type { RoastRequestDto } from './dto/roast-request.dto.js';
import type { RoastResponse } from './dto/roast-response.dto.js';
import {
  AiGeneratorError,
  AiRoastGenerator,
  errorName,
} from './generators/ai.generator.js';
import { TemplateRoastGenerator } from './generators/template.generator.js';

@Injectable()
export class RoastsService {
  private readonly logger = new Logger(RoastsService.name);

  constructor(
    private readonly aiGenerator: AiRoastGenerator,
    private readonly templateGenerator: TemplateRoastGenerator,
  ) {}

  async createRoasts(request: RoastRequestDto): Promise<RoastResponse> {
    if (this.aiGenerator.enabled) {
      try {
        return {
          source: 'ai',
          roasts: await this.aiGenerator.generate(request),
        };
      } catch (error) {
        this.logger.warn(
          `AI generator failed (${this.describe(error)}), falling back to templates`,
        );
      }
    }
    return {
      source: 'template',
      roasts: this.templateGenerator.generate(request),
    };
  }

  /** Only a reason code or an error class name: never the payload or a message. */
  private describe(error: unknown): string {
    return error instanceof AiGeneratorError ? error.reason : errorName(error);
  }
}
