import { readingSystemPrompt } from './reading.prompt.js';
import { templateReading } from './template.js';
import type { ReadingRequestDto } from './dto/reading-request.dto.js';

function request(): ReadingRequestDto {
  return {
    locale: 'tr',
    viewer: 'Mert',
    chat: {
      title: 'Tayfa',
      participantCount: 2,
      totalMessages: 40,
      activeDays: 3,
    },
    participants: [
      {
        name: 'Mert',
        messages: 30,
        sharePercent: 75,
        avgReplyMinutes: 4,
        nightPercent: 10,
        words: ['plan'],
      },
      {
        name: 'Emir',
        messages: 10,
        sharePercent: 25,
        avgReplyMinutes: null,
        nightPercent: 0,
      },
    ],
    lines: [
      {
        id: 'd0',
        kind: 'drama',
        name: 'Emir',
        replyTo: 'Mert',
        text: 'ya bana laf mı söylüyorsun',
      },
    ],
  };
}

describe('templateReading', () => {
  it('gives each person a different role and reads the fight', () => {
    const reading = templateReading(request());

    expect(reading.roles.map((role) => role.title)).toEqual([
      'Plan diyen',
      'Mert ile hesap',
    ]);
    expect(reading.captions[0]?.line).toBe(
      'Emir, Mert ile bunu kavgaya çeviriyor.',
    );
    expect(reading.vibeTitle).toBe('Hesaplaşma grubu');
    expect(reading.vibeLine).not.toMatch(/%|mesaj/);
    for (const role of reading.roles) {
      expect(role.line).not.toMatch(/%/);
    }
  });
});

describe('readingSystemPrompt', () => {
  it('asks for the social move instead of a restated quote', () => {
    const prompt = readingSystemPrompt('tr');

    expect(prompt).toContain('Do not restate the quote');
    expect(prompt).toContain('social move');
    expect(prompt).not.toContain('say less');
  });
});
