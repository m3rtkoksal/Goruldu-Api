import { Injectable, Logger } from '@nestjs/common';
import {
  AiGeneratorError,
  AiRoastGenerator,
  errorName,
} from '../roasts/generators/ai.generator.js';
import {
  ReadingLineDto,
  ReadingRequestDto,
} from './dto/reading-request.dto.js';
import type { ReadingResponse } from './dto/reading-response.dto.js';
import { readingSystemPrompt, readingUserMessage } from './reading.prompt.js';
import { redactLine } from './redact.js';
import { templateReading } from './template.js';

const TITLE_LIMIT = 48;
const LINE_LIMIT = 180;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clip(text: string, max: number): string {
  const characters = Array.from(text.trim());
  return characters.length > max
    ? characters.slice(0, max).join('').trimEnd()
    : characters.join('');
}

@Injectable()
export class ReadingService {
  private readonly logger = new Logger(ReadingService.name);

  constructor(private readonly ai: AiRoastGenerator) {}

  async create(request: ReadingRequestDto): Promise<ReadingResponse> {
    const cleaned = this.redact(request);
    if (this.ai.enabled) {
      try {
        const content = await this.ai.complete(
          readingSystemPrompt(cleaned.locale),
          readingUserMessage(cleaned),
          25_000,
        );
        return { source: 'ai', ...this.parse(content, cleaned) };
      } catch (error) {
        this.logger.warn(
          `AI reading failed (${this.describe(error)}), falling back to templates`,
        );
      }
    }
    return templateReading(cleaned);
  }

  private redact(request: ReadingRequestDto): ReadingRequestDto {
    const cleaned = new ReadingRequestDto();
    cleaned.locale = request.locale;
    cleaned.viewer = request.viewer;
    cleaned.chat = request.chat;
    cleaned.participants = request.participants;
    cleaned.lines = request.lines.map((line) => {
      const next = new ReadingLineDto();
      next.id = line.id;
      next.kind = line.kind;
      next.name = line.name;
      next.replyTo = line.replyTo;
      const text = redactLine(line.text);
      next.text = text.length > 0 ? text : '…';
      return next;
    });
    return cleaned;
  }

  private parse(
    content: string,
    request: ReadingRequestDto,
  ): Omit<ReadingResponse, 'source'> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new AiGeneratorError('invalid_json');
    }
    if (!isRecord(parsed)) {
      throw new AiGeneratorError('unexpected_reading_shape');
    }
    const vibeTitle = clip(stringField(parsed.vibeTitle), TITLE_LIMIT);
    const vibeLine = clip(stringField(parsed.vibeLine), LINE_LIMIT);
    if (vibeTitle === '' || vibeLine === '') {
      throw new AiGeneratorError('empty_vibe');
    }
    const roles = arrayField(parsed.roles);
    if (roles.length !== request.participants.length) {
      throw new AiGeneratorError('wrong_role_count');
    }
    const parsedRoles = request.participants.map((person, index) => {
      const item = roles[index];
      if (!isRecord(item) || !same(item.name, person.name)) {
        throw new AiGeneratorError('name_mismatch');
      }
      const title = clip(stringField(item.title), TITLE_LIMIT);
      const line = clip(stringField(item.line), LINE_LIMIT);
      if (title === '' || line === '') {
        throw new AiGeneratorError('empty_role');
      }
      return { name: person.name, title, line };
    });
    const captions = arrayField(parsed.captions);
    if (captions.length !== request.lines.length) {
      throw new AiGeneratorError('wrong_caption_count');
    }
    const parsedCaptions = request.lines.map((line, index) => {
      const item = captions[index];
      if (!isRecord(item) || !same(item.id, line.id)) {
        throw new AiGeneratorError('caption_mismatch');
      }
      return { id: line.id, line: clip(stringField(item.line), LINE_LIMIT) };
    });
    return {
      vibeTitle,
      vibeLine,
      roles: parsedRoles,
      captions: parsedCaptions,
    };
  }

  private describe(error: unknown): string {
    return error instanceof AiGeneratorError ? error.reason : errorName(error);
  }
}

function stringField(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function arrayField(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function same(candidate: unknown, expected: string): boolean {
  return (
    typeof candidate === 'string' &&
    candidate.trim().normalize('NFC') === expected.trim().normalize('NFC')
  );
}
