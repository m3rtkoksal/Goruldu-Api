export type RoastSource = 'ai' | 'template';

export interface Roast {
  name: string;
  line: string;
}

export interface RoastResponse {
  source: RoastSource;
  roasts: Roast[];
}
