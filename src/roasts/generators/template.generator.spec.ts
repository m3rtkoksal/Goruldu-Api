import {
  liseTayfa,
  participant,
  type ParticipantBody,
  type RoastRequestBody,
} from '../../../test/fixtures/lise-tayfa.js';
import type { RoastRequestDto } from '../dto/roast-request.dto.js';
import { EN_TEMPLATES } from '../templates/en.js';
import { TR_TEMPLATES } from '../templates/tr.js';
import {
  TRAITS,
  type TemplateSet,
  type TemplateValues,
} from '../templates/types.js';
import { MAX_LINE_LENGTH } from './roast-generator.js';
import { TemplateRoastGenerator } from './template.generator.js';
import { pickTraits } from './traits.js';

const EMOJI = /\p{Extended_Pictographic}/u;
const TARGET_LINE_LENGTH = 140;

const TEMPLATE_SETS: [string, TemplateSet][] = [
  ['tr', TR_TEMPLATES],
  ['en', EN_TEMPLATES],
];

const REALISTIC_VALUES: TemplateValues = {
  messages: 98_765,
  sharePercent: 100,
  replyMinutes: 1_439,
  nightPercent: 100,
  capsCount: 12_345,
  mediaCount: 12_345,
  silenceDays: 365,
  monologue: 1_234,
  planBreaks: 1_234,
  dramaCount: 12_345,
  laughCount: 12_345,
};

const EXTREME_VALUES: TemplateValues = {
  messages: 987_654_321,
  sharePercent: 100,
  replyMinutes: 987_654_321,
  nightPercent: 100,
  capsCount: 987_654_321,
  mediaCount: 987_654_321,
  silenceDays: 987_654_321,
  monologue: 987_654_321,
  planBreaks: 987_654_321,
  dramaCount: 987_654_321,
  laughCount: 987_654_321,
};

function request(
  participants: ParticipantBody[],
  locale: 'tr' | 'en' = 'tr',
  title = 'Test Grubu',
): RoastRequestDto {
  const body: RoastRequestBody = {
    locale,
    chat: {
      title,
      participantCount: participants.length,
      totalMessages: 10_000,
      activeDays: 100,
      topWords: [],
    },
    participants,
  };
  return body;
}

/** Four unremarkable members plus the one under test, so shares stay realistic. */
function groupWith(subject: ParticipantBody): RoastRequestDto {
  return request([
    participant('Ayşe', { sharePercent: 22 }),
    participant('Fatma', { sharePercent: 20 }),
    subject,
    participant('Ali', { sharePercent: 19 }),
    participant('Veli', { sharePercent: 19 }),
  ]);
}

describe('TemplateRoastGenerator', () => {
  const generator = new TemplateRoastGenerator();

  it('returns one roast per participant, in order, with the same names', () => {
    const body = liseTayfa('tr');
    const roasts = generator.generate(body);

    expect(roasts.map((roast) => roast.name)).toEqual(
      body.participants.map((member) => member.name),
    );
    for (const roast of roasts) {
      expect(roast.line.length).toBeGreaterThan(0);
    }
  });

  it('is deterministic', () => {
    expect(generator.generate(liseTayfa('tr'))).toEqual(
      generator.generate(liseTayfa('tr')),
    );
    expect(generator.generate(liseTayfa('en'))).toEqual(
      generator.generate(liseTayfa('en')),
    );
  });

  it('picks the variant from the chat title and the name', () => {
    const lines = new Set(
      ['Lise Tayfa', 'Aile', 'Ofis', 'Halı Saha', 'Tatil 2026', 'Kuzenler'].map(
        (title) => {
          const body = request(
            [
              participant('Burak', { sharePercent: 60 }),
              participant('Deniz', { sharePercent: 40 }),
            ],
            'tr',
            title,
          );
          return generator.generate(body)[0].line;
        },
      ),
    );
    expect(lines.size).toBeGreaterThan(1);
  });

  it('writes Turkish lines with Turkish number formatting', () => {
    const roasts = generator.generate(liseTayfa('tr'));
    const byName = new Map(roasts.map((roast) => [roast.name, roast.line]));

    expect(byName.get('Burak')).toMatch(/9\.812|%23/);
    expect(byName.get('Deniz')).toContain('9 saat');
    expect(byName.get('Elif')).toContain('14');
    expect(byName.get('Emre')).toContain('318');
    expect(byName.get('Zeynep')).toContain('2.260');
    expect(byName.get('Selin')).toContain('1.420');
    expect(roasts.map((roast) => roast.line).join(' ')).not.toMatch(/\d,\d{3}/);
  });

  it('writes English lines with English number formatting', () => {
    const roasts = generator.generate(liseTayfa('en'));
    const byName = new Map(roasts.map((roast) => [roast.name, roast.line]));

    expect(byName.get('Burak')).toMatch(/9,812|23%/);
    expect(byName.get('Deniz')).toContain('9 hours');
    expect(byName.get('Zeynep')).toContain('2,260');
    expect(byName.get('Selin')).toContain('1,420');
    expect(roasts.map((roast) => roast.line).join(' ')).not.toMatch(
      /\d\.\d{3}/,
    );
  });

  it('gives different sentences to people who share a trait', () => {
    const body = request([
      participant('Ayşe', { sharePercent: 40 }),
      participant('Bora', { sharePercent: 15, planBreaks: 9 }),
      participant('Cem', { sharePercent: 15, planBreaks: 9 }),
      participant('Derya', { sharePercent: 15, planBreaks: 9 }),
      participant('Ece', { sharePercent: 15, planBreaks: 9 }),
    ]);
    const lines = generator
      .generate(body)
      .slice(1)
      .map((roast) => roast.line);

    expect(new Set(lines).size).toBe(lines.length);
  });

  it('handles the smallest valid chat', () => {
    const members = [
      participant('A', { messages: 1, sharePercent: 100, laughCount: 0 }),
      participant('B', {
        messages: 0,
        sharePercent: 0,
        avgReplyMinutes: null,
        laughCount: 0,
        mediaCount: 0,
        dramaCount: 0,
      }),
    ];
    for (const locale of ['tr', 'en'] as const) {
      const roasts = generator.generate(request(members, locale));
      expect(roasts).toHaveLength(2);
      for (const roast of roasts) {
        expect(roast.line).not.toMatch(/undefined|NaN/);
      }
    }
  });
});

describe('pickTraits', () => {
  it('reads the sample group the way a friend would', () => {
    expect(pickTraits(liseTayfa())).toEqual([
      'topTalker',
      'media',
      'capsLock',
      'laugher',
      'nightOwl',
      'planBreaker',
      'quiet',
      'slowReplier',
    ]);
  });

  it.each([
    ['slowReplier', { avgReplyMinutes: 554 }],
    ['planBreaker', { planBreaks: 14 }],
    ['ghost', { longestSilenceDays: 31 }],
    ['nightOwl', { nightPercent: 38 }],
    ['capsLock', { capsCount: 80 }],
    ['monologue', { longestMonologue: 27 }],
    ['drama', { dramaCount: 150 }],
    ['laugher', { laughCount: 400 }],
    ['media', { mediaCount: 350 }],
  ] as const)('picks %s for a clear case', (trait, overrides) => {
    const subject = participant('Zeynep', { sharePercent: 20, ...overrides });
    expect(pickTraits(groupWith(subject))[2]).toBe(trait);
  });

  it('gives the top talker line only to the member with the largest share', () => {
    const traits = pickTraits(
      request([
        participant('Burak', { sharePercent: 45, planBreaks: 20 }),
        participant('Zeynep', { sharePercent: 30 }),
        participant('Emre', { sharePercent: 25 }),
      ]),
    );
    expect(traits).toEqual(['topTalker', 'average', 'average']);
  });

  it('does not crown a top talker when shares are balanced', () => {
    const traits = pickTraits(
      request([
        participant('Burak', { sharePercent: 51 }),
        participant('Zeynep', { sharePercent: 49 }),
      ]),
    );
    expect(traits).toEqual(['average', 'average']);
  });

  it('treats missing reply data as no trait', () => {
    const subject = participant('Zeynep', {
      sharePercent: 20,
      avgReplyMinutes: null,
    });
    expect(pickTraits(groupWith(subject))[2]).toBe('average');
  });

  it('calls a member with a small share quiet', () => {
    const subject = participant('Zeynep', {
      messages: 40,
      sharePercent: 2,
      laughCount: 2,
      mediaCount: 1,
      dramaCount: 0,
    });
    expect(pickTraits(groupWith(subject))[2]).toBe('quiet');
  });

  it('prefers the more striking of two traits', () => {
    const subject = participant('Deniz', {
      sharePercent: 20,
      avgReplyMinutes: 554,
      longestSilenceDays: 15,
    });
    expect(pickTraits(groupWith(subject))[2]).toBe('slowReplier');
  });
});

describe.each(TEMPLATE_SETS)('%s templates', (_locale, templates) => {
  const allLines = (values: TemplateValues): string[] =>
    TRAITS.flatMap((trait) =>
      templates[trait].map((template) => template(values)),
    );

  it('has at least three variants for every trait', () => {
    for (const trait of TRAITS) {
      expect(templates[trait].length).toBeGreaterThanOrEqual(3);
    }
  });

  it('stays short with realistic numbers', () => {
    for (const line of allLines(REALISTIC_VALUES)) {
      expect(line.length).toBeLessThanOrEqual(TARGET_LINE_LENGTH);
    }
  });

  it('never exceeds the hard limit, even with absurd numbers', () => {
    for (const line of allLines(EXTREME_VALUES)) {
      expect(line.length).toBeLessThanOrEqual(MAX_LINE_LENGTH);
    }
  });

  it('contains no emoji and no leftover placeholders', () => {
    for (const line of allLines(REALISTIC_VALUES)) {
      expect(line).not.toMatch(EMOJI);
      expect(line).not.toMatch(/undefined|NaN|\$\{/);
      expect(line.trim()).toBe(line);
    }
  });
});
