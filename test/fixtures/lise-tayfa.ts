export interface ParticipantBody {
  name: string;
  messages: number;
  sharePercent: number;
  avgReplyMinutes: number | null;
  nightPercent: number;
  capsCount: number;
  mediaCount: number;
  longestSilenceDays: number;
  longestMonologue: number;
  planBreaks: number;
  dramaCount: number;
  laughCount: number;
}

export interface RoastRequestBody {
  locale: 'tr' | 'en';
  chat: {
    title: string;
    participantCount: number;
    totalMessages: number;
    activeDays: number;
    topWords: { word: string; count: number }[];
  };
  participants: ParticipantBody[];
}

export function participant(
  name: string,
  overrides: Partial<ParticipantBody> = {},
): ParticipantBody {
  return {
    name,
    messages: 1000,
    sharePercent: 10,
    avgReplyMinutes: 10,
    nightPercent: 2,
    capsCount: 0,
    mediaCount: 20,
    longestSilenceDays: 2,
    longestMonologue: 3,
    planBreaks: 0,
    dramaCount: 5,
    laughCount: 40,
    ...overrides,
  };
}

export function liseTayfa(locale: 'tr' | 'en' = 'tr'): RoastRequestBody {
  return {
    locale,
    chat: {
      title: 'Lise Tayfa',
      participantCount: 8,
      totalMessages: 42318,
      activeDays: 331,
      topWords: [
        { word: 'kanka', count: 3204 },
        { word: 'aynen', count: 2871 },
        { word: 'tamam', count: 1990 },
      ],
    },
    participants: [
      {
        name: 'Burak',
        messages: 9812,
        sharePercent: 23,
        avgReplyMinutes: 3,
        nightPercent: 5,
        capsCount: 64,
        mediaCount: 804,
        longestSilenceDays: 2,
        longestMonologue: 19,
        planBreaks: 3,
        dramaCount: 212,
        laughCount: 910,
      },
      {
        name: 'Zeynep',
        messages: 8140,
        sharePercent: 19,
        avgReplyMinutes: 6,
        nightPercent: 8,
        capsCount: 22,
        mediaCount: 2260,
        longestSilenceDays: 3,
        longestMonologue: 9,
        planBreaks: 1,
        dramaCount: 190,
        laughCount: 905,
      },
      {
        name: 'Emre',
        messages: 6455,
        sharePercent: 15,
        avgReplyMinutes: 9,
        nightPercent: 4,
        capsCount: 318,
        mediaCount: 410,
        longestSilenceDays: 4,
        longestMonologue: 11,
        planBreaks: 2,
        dramaCount: 240,
        laughCount: 520,
      },
      {
        name: 'Selin',
        messages: 5901,
        sharePercent: 14,
        avgReplyMinutes: 14,
        nightPercent: 7,
        capsCount: 9,
        mediaCount: 540,
        longestSilenceDays: 5,
        longestMonologue: 7,
        planBreaks: 0,
        dramaCount: 96,
        laughCount: 1420,
      },
      {
        name: 'Can',
        messages: 4720,
        sharePercent: 11,
        avgReplyMinutes: 21,
        nightPercent: 38,
        capsCount: 12,
        mediaCount: 388,
        longestSilenceDays: 6,
        longestMonologue: 8,
        planBreaks: 4,
        dramaCount: 77,
        laughCount: 410,
      },
      {
        name: 'Elif',
        messages: 3610,
        sharePercent: 9,
        avgReplyMinutes: 35,
        nightPercent: 3,
        capsCount: 5,
        mediaCount: 295,
        longestSilenceDays: 9,
        longestMonologue: 6,
        planBreaks: 14,
        dramaCount: 130,
        laughCount: 372,
      },
      {
        name: 'Mert',
        messages: 2480,
        sharePercent: 6,
        avgReplyMinutes: 48,
        nightPercent: 9,
        capsCount: 3,
        mediaCount: 160,
        longestSilenceDays: 11,
        longestMonologue: 5,
        planBreaks: 1,
        dramaCount: 41,
        laughCount: 201,
      },
      {
        name: 'Deniz',
        messages: 1200,
        sharePercent: 3,
        avgReplyMinutes: 554,
        nightPercent: 12,
        capsCount: 1,
        mediaCount: 64,
        longestSilenceDays: 31,
        longestMonologue: 4,
        planBreaks: 2,
        dramaCount: 18,
        laughCount: 96,
      },
    ],
  };
}
