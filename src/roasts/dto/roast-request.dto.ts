import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDefined,
  IsIn,
  IsInt,
  IsObject,
  IsString,
  Length,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export const LOCALES = ['tr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export class TopWordDto {
  @IsString()
  @Length(1, 40)
  word: string;

  @IsInt()
  @Min(1)
  count: number;
}

export class ChatSummaryDto {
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

  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => TopWordDto)
  topWords: TopWordDto[];
}

export class ParticipantDto {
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

  @ValidateIf(
    (participant: ParticipantDto) => participant.avgReplyMinutes !== null,
  )
  @IsInt()
  @Min(0)
  avgReplyMinutes: number | null;

  @IsInt()
  @Min(0)
  @Max(100)
  nightPercent: number;

  @IsInt()
  @Min(0)
  capsCount: number;

  @IsInt()
  @Min(0)
  mediaCount: number;

  @IsInt()
  @Min(0)
  longestSilenceDays: number;

  @IsInt()
  @Min(0)
  longestMonologue: number;

  @IsInt()
  @Min(0)
  planBreaks: number;

  @IsInt()
  @Min(0)
  dramaCount: number;

  @IsInt()
  @Min(0)
  laughCount: number;
}

export class RoastRequestDto {
  @IsIn(LOCALES)
  locale: Locale;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => ChatSummaryDto)
  chat: ChatSummaryDto;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => ParticipantDto)
  participants: ParticipantDto[];
}
