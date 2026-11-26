import { Injectable } from '@nestjs/common';
import type {
  Locale,
  ParticipantDto,
  RoastRequestDto,
} from '../dto/roast-request.dto.js';
import type { Roast } from '../dto/roast-response.dto.js';
import { EN_TEMPLATES } from '../templates/en.js';
import { TR_TEMPLATES } from '../templates/tr.js';
import type { TemplateSet, TemplateValues, Trait } from '../templates/types.js';
import type { RoastGenerator } from './roast-generator.js';
import { pickTraits } from './traits.js';

const TEMPLATES: Record<Locale, TemplateSet> = {
  tr: TR_TEMPLATES,
  en: EN_TEMPLATES,
};

/** FNV-1a, so the chosen variant is stable across processes and platforms. */
function stableHash(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function toTemplateValues(participant: ParticipantDto): TemplateValues {
  return {
    messages: participant.messages,
    sharePercent: participant.sharePercent,
    replyMinutes: participant.avgReplyMinutes ?? 0,
    nightPercent: participant.nightPercent,
    capsCount: participant.capsCount,
    mediaCount: participant.mediaCount,
    silenceDays: participant.longestSilenceDays,
    monologue: participant.longestMonologue,
    planBreaks: participant.planBreaks,
    dramaCount: participant.dramaCount,
    laughCount: participant.laughCount,
  };
}

@Injectable()
export class TemplateRoastGenerator implements RoastGenerator {
  generate(request: RoastRequestDto): Roast[] {
    const templates = TEMPLATES[request.locale];
    const traits = pickTraits(request);
    const usedVariants = new Map<Trait, Set<number>>();

    return request.participants.map((participant, index) => {
      const trait = traits[index];
      const variants = templates[trait];
      const used = usedVariants.get(trait) ?? new Set<number>();
      usedVariants.set(trait, used);

      const preferred =
        stableHash(`${request.chat.title}\u0000${participant.name}`) %
        variants.length;
      const variant = this.firstUnused(preferred, variants.length, used);
      used.add(variant);

      return {
        name: participant.name,
        line: variants[variant](toTemplateValues(participant)),
      };
    });
  }

  private firstUnused(
    preferred: number,
    total: number,
    used: ReadonlySet<number>,
  ): number {
    for (let offset = 0; offset < total; offset += 1) {
      const candidate = (preferred + offset) % total;
      if (!used.has(candidate)) {
        return candidate;
      }
    }
    return preferred;
  }
}
