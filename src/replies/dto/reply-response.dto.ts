export const DECLINE_REASONS = ['minor', 'unwanted', 'harm'] as const;
export type DeclineReason = (typeof DECLINE_REASONS)[number];

export const REPLY_COUNT = 3;

export type ReplyResponse =
  | { status: 'ok'; replies: string[] }
  | { status: 'declined'; reason: DeclineReason; replies: [] };
