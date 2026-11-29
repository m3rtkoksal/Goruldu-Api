import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  Length,
  ValidateNested,
} from 'class-validator';
import { LOCALES, type Locale } from '../../roasts/dto/roast-request.dto.js';

export const TONES = [
  'playful',
  'flirty',
  'warm',
  'distant',
  'direct',
] as const;
export type Tone = (typeof TONES)[number];

export const SENDERS = ['me', 'them', 'unknown'] as const;
export type Sender = (typeof SENDERS)[number];

export const MAX_LINES = 24;
export const MAX_LINE_LENGTH = 300;
export const MAX_CONTEXT_LENGTH = 140;
export const MAX_AVOID = 6;
export const MAX_REPLY_LENGTH = 280;

export class ReplyLineDto {
  @IsIn(SENDERS)
  from: Sender;

  @IsString()
  @Length(1, MAX_LINE_LENGTH)
  text: string;
}

export class ReplyRequestDto {
  @IsIn(LOCALES)
  locale: Locale;

  @IsIn(TONES)
  tone: Tone;

  @IsOptional()
  @IsString()
  @Length(1, MAX_CONTEXT_LENGTH)
  context?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_LINES)
  @ValidateNested({ each: true })
  @Type(() => ReplyLineDto)
  lines: ReplyLineDto[];

  /** Suggestions already shown, so a rewrite does not repeat them. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_AVOID)
  @IsString({ each: true })
  @Length(1, MAX_REPLY_LENGTH, { each: true })
  avoid?: string[];
}
