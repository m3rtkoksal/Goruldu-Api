import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readPositiveInt, readString } from '../../config/env.js';
import type { RoastRequestDto } from '../dto/roast-request.dto.js';
import type { Roast } from '../dto/roast-response.dto.js';
import { buildSystemPrompt, buildUserMessage } from './ai.prompt.js';
import { MAX_LINE_LENGTH, type RoastGenerator } from './roast-generator.js';

const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_MODEL = 'gpt-4o-mini';
const DEFAULT_TIMEOUT_MS = 12_000;

/** Carries a short, payload-free reason that is safe to log. */
export class AiGeneratorError extends Error {
  constructor(readonly reason: string) {
    super(reason);
    this.name = 'AiGeneratorError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Duck-typed so that errors from another realm (e.g. DOMException) work too. */
export function errorName(error: unknown): string {
  return isRecord(error) && typeof error.name === 'string'
    ? error.name
    : 'UnknownError';
}

function sameName(candidate: unknown, expected: string): boolean {
  return (
    typeof candidate === 'string' &&
    candidate.trim().normalize('NFC') === expected.trim().normalize('NFC')
  );
}

function truncate(text: string, maxLength: number): string {
  const characters = Array.from(text);
  return characters.length > maxLength
    ? characters.slice(0, maxLength).join('').trimEnd()
    : text;
}

@Injectable()
export class AiRoastGenerator implements RoastGenerator {
  private readonly apiKey: string | undefined;
  private readonly endpoint: string;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(config: ConfigService) {
    this.apiKey = readString(config.get<string>('AI_API_KEY'));
    const baseUrl =
      readString(config.get<string>('AI_BASE_URL')) ?? DEFAULT_BASE_URL;
    this.endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
    this.model = readString(config.get<string>('AI_MODEL')) ?? DEFAULT_MODEL;
    this.timeoutMs = readPositiveInt(
      config.get<string>('AI_TIMEOUT_MS'),
      DEFAULT_TIMEOUT_MS,
    );
  }

  get enabled(): boolean {
    return this.apiKey !== undefined;
  }

  async generate(request: RoastRequestDto): Promise<Roast[]> {
    const content = await this.complete(
      buildSystemPrompt(request.locale),
      buildUserMessage(request),
    );
    return this.parseRoasts(content, request);
  }

  /** One JSON completion. Throws when no key is set. */
  async complete(
    system: string,
    user: string,
    timeoutMs = this.timeoutMs,
  ): Promise<string> {
    if (!this.apiKey) {
      throw new AiGeneratorError('not_configured');
    }
    return this.requestContent(system, user, this.apiKey, timeoutMs);
  }

  private async requestContent(
    system: string,
    user: string,
    apiKey: string,
    timeoutMs: number,
  ): Promise<string> {
    let payload: unknown;
    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${apiKey}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) {
        throw new AiGeneratorError(`http_${response.status}`);
      }
      payload = await response.json();
    } catch (error) {
      throw this.toGeneratorError(error);
    }

    const choices = isRecord(payload) ? payload.choices : undefined;
    const first: unknown = Array.isArray(choices) ? choices[0] : undefined;
    const message = isRecord(first) ? first.message : undefined;
    const content = isRecord(message) ? message.content : undefined;
    if (typeof content !== 'string') {
      throw new AiGeneratorError('unexpected_completion_shape');
    }
    return content;
  }

  private parseRoasts(content: string, request: RoastRequestDto): Roast[] {
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new AiGeneratorError('invalid_json');
    }

    const items = isRecord(parsed) ? parsed.roasts : undefined;
    if (!Array.isArray(items)) {
      throw new AiGeneratorError('missing_roasts');
    }
    if (items.length !== request.participants.length) {
      throw new AiGeneratorError('wrong_roast_count');
    }

    return request.participants.map((participant, index) => {
      const item: unknown = items[index];
      if (!isRecord(item) || !sameName(item.name, participant.name)) {
        throw new AiGeneratorError('name_mismatch');
      }
      const line = typeof item.line === 'string' ? item.line.trim() : '';
      if (line === '') {
        throw new AiGeneratorError('empty_line');
      }
      return {
        name: participant.name,
        line: truncate(line, MAX_LINE_LENGTH),
      };
    });
  }

  private toGeneratorError(error: unknown): AiGeneratorError {
    if (error instanceof AiGeneratorError) {
      return error;
    }
    const name = errorName(error);
    if (name === 'TimeoutError' || name === 'AbortError') {
      return new AiGeneratorError('timeout');
    }
    if (name === 'SyntaxError') {
      return new AiGeneratorError('invalid_response_body');
    }
    return new AiGeneratorError(`request_failed_${name}`);
  }
}
