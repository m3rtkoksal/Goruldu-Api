export const TRAITS = [
  'topTalker',
  'slowReplier',
  'planBreaker',
  'ghost',
  'nightOwl',
  'capsLock',
  'monologue',
  'drama',
  'laugher',
  'media',
  'quiet',
  'average',
] as const;

export type Trait = (typeof TRAITS)[number];

export interface TemplateValues {
  messages: number;
  sharePercent: number;
  replyMinutes: number;
  nightPercent: number;
  capsCount: number;
  mediaCount: number;
  silenceDays: number;
  monologue: number;
  planBreaks: number;
  dramaCount: number;
  laughCount: number;
}

export type Template = (values: TemplateValues) => string;

export type TemplateSet = Record<Trait, readonly Template[]>;
