import type { RoastRequestDto } from '../dto/roast-request.dto.js';
import type { Roast } from '../dto/roast-response.dto.js';

export const MAX_LINE_LENGTH = 220;

export interface RoastGenerator {
  /** Returns exactly one roast per participant, in request order. */
  generate(request: RoastRequestDto): Roast[] | Promise<Roast[]>;
}
