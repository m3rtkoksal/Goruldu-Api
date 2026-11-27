import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDefined,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { LOCALES, type Locale } from '../../roasts/dto/roast-request.dto.js';

export const LINE_KINDS = ['drama', 'moment', 'voice', 'clique'] as const;
export type LineKind = (typeof LINE_KINDS)[number];

export class ReadingChatDto {
  @IsString()
  @Length(1, 80)
  title: string;

  @IsInt()
  @Min(2)
  participantCount: number;

  @IsInt()
  @Min(1)
  totalMessages: number;

  @IsInt()
  @Min(1)
  activeDays: number;
}

export class ReadingPersonDto {
  @IsString()
  @Length(1, 40)
  name: string;

  @IsInt()
  @Min(0)
  messages: number;

  @IsInt()
  @Min(0)
  @Max(100)
  sharePercent: number;

  @ValidateIf((person: ReadingPersonDto) => person.avgReplyMinutes !== null)
  @IsInt()
  @Min(0)
  avgReplyMinutes: number | null;

  @IsInt()
  @Min(0)
  @Max(100)
  nightPercent: number;

  /** Words this person repeats. Missing on older clients. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  @IsString({ each: true })
  @Length(1, 24, { each: true })
  words?: string[];
}

export class ReadingLineDto {
  @IsString()
  @Length(1, 8)
  id: string;

  @IsIn(LINE_KINDS)
  kind: LineKind;

  @IsString()
  @Length(1, 40)
  name: string;

  @IsOptional()
  @IsString()
  @Length(1, 40)
  replyTo?: string;

  @IsString()
  @Length(1, 180)
  text: string;
}

export class ReadingRequestDto {
  @IsIn(LOCALES)
  locale: Locale;

  @IsString()
  @Length(1, 40)
  viewer: string;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => ReadingChatDto)
  chat: ReadingChatDto;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => ReadingPersonDto)
  participants: ReadingPersonDto[];

  @IsArray()
  @ArrayMaxSize(16)
  @ValidateNested({ each: true })
  @Type(() => ReadingLineDto)
  lines: ReadingLineDto[];
}
