import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { redactLine } from '../reading/redact.js';
import {
  AiGeneratorError,
  AiRoastGenerator,
  errorName,
} from '../roasts/generators/ai.generator.js';
import {
  MAX_REPLY_LENGTH,
  ReplyLineDto,
  ReplyRequestDto,
} from './dto/reply-request.dto.js';
import {
  DECLINE_REASONS,
  REPLY_COUNT,
  type DeclineReason,
  type ReplyResponse,
} from './dto/reply-response.dto.js';
import { replySystemPrompt, replyUserMessage } from './replies.prompt.js';

const TIMEOUT_MS = 20_000;
const REDACTED = '…';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDeclineReason(value: unknown): value is DeclineReason {
  return DECLINE_REASONS.some((reason) => reason === value);
}

function clip(text: string, max: number): string {
  const characters = Array.from(text.trim());
  return characters.length > max
    ? characters.slice(0, max).join('').trimEnd()
    : characters.join('');
}

/** Models sometimes wrap a message in quotation marks although told not to. */
function unquote(text: string): string {
  const match = /^["“”'‘’«](.*)["“”'‘’»]$/su.exec(text.trim());
  return match ? match[1].trim() : text.trim();
}

@Injectable()
export class RepliesService {
  private readonly logger = new Logger(RepliesService.name);

  constructor(private readonly ai: AiRoastGenerator) {}

  /**
   * There is no template fallback here: a canned sentence cannot answer a
   * message it has not read, so a failure is reported as 503 instead.
   */
  async create(request: ReplyRequestDto): Promise<ReplyResponse> {
    if (!this.ai.enabled) {
      throw new ServiceUnavailableException('Replies are not available');
    }
    const cleaned = this.redact(request);
    try {
      const content = await this.ai.complete(
        replySystemPrompt(cleaned.locale, cleaned.tone),
        replyUserMessage(cleaned),
        TIMEOUT_MS,
      );
      return this.parse(content);
    } catch (error) {
      this.logger.warn(`AI replies failed (${this.describe(error)})`);
      throw new ServiceUnavailableException('Replies are not available');
    }
  }

  private redact(request: ReplyRequestDto): ReplyRequestDto {
    const cleaned = new ReplyRequestDto();
    cleaned.locale = request.locale;
    cleaned.tone = request.tone;
    cleaned.avoid = request.avoid;
    const context =
      request.context === undefined ? '' : redactLine(request.context);
    cleaned.context = context.length > 0 ? context : undefined;
    cleaned.lines = request.lines.map((line) => {
      const next = new ReplyLineDto();
      next.from = line.from;
      const text = redactLine(line.text);
      next.text = text.length > 0 ? text : REDACTED;
      return next;
    });
    return cleaned;
  }

  private parse(content: string): ReplyResponse {
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new AiGeneratorError('invalid_json');
    }
    if (!isRecord(parsed)) {
      throw new AiGeneratorError('unexpected_replies_shape');
    }
    if (parsed.decline !== null && parsed.decline !== undefined) {
      if (!isDeclineReason(parsed.decline)) {
        throw new AiGeneratorError('unknown_decline_reason');
      }
      return { status: 'declined', reason: parsed.decline, replies: [] };
    }
    const items = Array.isArray(parsed.replies) ? parsed.replies : [];
    const replies: string[] = [];
    for (const item of items) {
      const text =
        typeof item === 'string' ? clip(unquote(item), MAX_REPLY_LENGTH) : '';
      if (text !== '' && !replies.includes(text)) {
        replies.push(text);
      }
    }
    if (replies.length < REPLY_COUNT) {
      throw new AiGeneratorError('too_few_replies');
    }
    return { status: 'ok', replies: replies.slice(0, REPLY_COUNT) };
  }

  private describe(error: unknown): string {
    return error instanceof AiGeneratorError ? error.reason : errorName(error);
  }
}
