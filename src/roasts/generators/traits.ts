import type {
  ParticipantDto,
  RoastRequestDto,
} from '../dto/roast-request.dto.js';
import type { Trait } from '../templates/types.js';

/**
 * A rule turns one statistic into an intensity: 0 means "not worth a joke",
 * 1 means "notable", higher means "more striking". The thresholds are product
 * judgement calls and are meant to be tuned here.
 */
interface TraitRule {
  trait: Trait;
  intensity(participant: ParticipantDto): number;
}

const MAX_INTENSITY = 3;
const GROUP_CHAMPION_BONUS = 1.3;
const TOP_TALKER_SHARE_FACTOR = 1.25;
const QUIET_SHARE_FACTOR = 0.5;

function threshold(value: number, minimum: number, notable: number): number {
  return value >= minimum ? value / notable : 0;
}

function rate(
  count: number,
  messages: number,
  minimumCount: number,
  notableRate: number,
): number {
  if (count < minimumCount || messages <= 0) {
    return 0;
  }
  return count / messages / notableRate;
}

// Order is the tie-breaker: earlier rules win when scores are equal.
const RULES: readonly TraitRule[] = [
  {
    trait: 'slowReplier',
    intensity: (p) => threshold(p.avgReplyMinutes ?? 0, 90, 120),
  },
  { trait: 'planBreaker', intensity: (p) => threshold(p.planBreaks, 5, 5) },
  { trait: 'ghost', intensity: (p) => threshold(p.longestSilenceDays, 14, 14) },
  {
    trait: 'nightOwl',
    intensity: (p) =>
      p.messages >= 20 ? threshold(p.nightPercent, 15, 15) : 0,
  },
  {
    trait: 'capsLock',
    intensity: (p) => rate(p.capsCount, p.messages, 10, 0.02),
  },
  {
    trait: 'monologue',
    intensity: (p) => threshold(p.longestMonologue, 10, 12),
  },
  {
    trait: 'drama',
    intensity: (p) => rate(p.dramaCount, p.messages, 20, 0.04),
  },
  {
    trait: 'laugher',
    intensity: (p) => rate(p.laughCount, p.messages, 30, 0.12),
  },
  {
    trait: 'media',
    intensity: (p) => rate(p.mediaCount, p.messages, 30, 0.12),
  },
];

function findTopTalker(
  participants: readonly ParticipantDto[],
  fairShare: number,
): number {
  let top = 0;
  participants.forEach((participant, index) => {
    const best = participants[top];
    if (
      participant.sharePercent > best.sharePercent ||
      (participant.sharePercent === best.sharePercent &&
        participant.messages > best.messages)
    ) {
      top = index;
    }
  });
  const candidate = participants[top];
  const clearlyAhead =
    candidate.messages > 0 &&
    candidate.sharePercent >= fairShare * TOP_TALKER_SHARE_FACTOR;
  return clearlyAhead ? top : -1;
}

/** Picks the single most striking trait for every participant, in order. */
export function pickTraits(request: RoastRequestDto): Trait[] {
  const { participants, chat } = request;
  const fairShare = 100 / Math.max(chat.participantCount, participants.length);
  const topTalker = findTopTalker(participants, fairShare);

  const intensities = RULES.map((rule) =>
    participants.map((participant) => rule.intensity(participant)),
  );
  const groupMaxima = intensities.map((values) => Math.max(...values));

  return participants.map((participant, index) => {
    if (index === topTalker) {
      return 'topTalker';
    }

    let bestTrait: Trait | undefined;
    let bestScore = 0;
    RULES.forEach((rule, ruleIndex) => {
      const intensity = intensities[ruleIndex][index];
      const isChampion = intensity > 0 && intensity === groupMaxima[ruleIndex];
      const score =
        Math.min(intensity, MAX_INTENSITY) *
        (isChampion ? GROUP_CHAMPION_BONUS : 1);
      if (score >= 1 && score > bestScore) {
        bestTrait = rule.trait;
        bestScore = score;
      }
    });

    if (bestTrait) {
      return bestTrait;
    }
    return participant.sharePercent <= fairShare * QUIET_SHARE_FACTOR
      ? 'quiet'
      : 'average';
  });
}
