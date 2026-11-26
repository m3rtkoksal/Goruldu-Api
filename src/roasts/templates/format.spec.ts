import {
  formatDurationEn,
  formatDurationTr,
  formatNumberEn,
  formatNumberTr,
  formatPercentPossessiveTr,
  pluralizeEn,
} from './format.js';

describe('number formatting', () => {
  it('uses a dot as the Turkish thousands separator', () => {
    expect(formatNumberTr(9812)).toBe('9.812');
    expect(formatNumberTr(1234567)).toBe('1.234.567');
    expect(formatNumberTr(999)).toBe('999');
    expect(formatNumberTr(0)).toBe('0');
  });

  it('uses a comma as the English thousands separator', () => {
    expect(formatNumberEn(9812)).toBe('9,812');
    expect(formatNumberEn(1234567)).toBe('1,234,567');
    expect(formatNumberEn(42)).toBe('42');
  });

  it('pluralizes English nouns', () => {
    expect(pluralizeEn(1, 'message')).toBe('1 message');
    expect(pluralizeEn(0, 'message')).toBe('0 messages');
    expect(pluralizeEn(9812, 'message')).toBe('9,812 messages');
  });
});

describe('duration formatting', () => {
  it.each([
    [0, '0 dakika', '0 minutes'],
    [1, '1 dakika', '1 minute'],
    [45, '45 dakika', '45 minutes'],
    [60, '1 saat', '1 hour'],
    [554, '9 saat', '9 hours'],
    [1440, '24 saat', '24 hours'],
    [2880, '2 gün', '2 days'],
    [10080, '7 gün', '7 days'],
  ])('formats %i minutes', (minutes, turkish, english) => {
    expect(formatDurationTr(minutes)).toBe(turkish);
    expect(formatDurationEn(minutes)).toBe(english);
  });
});

describe('Turkish percentage suffix', () => {
  it.each([
    [0, "%0'ı"],
    [1, "%1'i"],
    [2, "%2'si"],
    [3, "%3'ü"],
    [4, "%4'ü"],
    [5, "%5'i"],
    [6, "%6'sı"],
    [7, "%7'si"],
    [8, "%8'i"],
    [9, "%9'u"],
    [10, "%10'u"],
    [20, "%20'si"],
    [23, "%23'ü"],
    [30, "%30'u"],
    [38, "%38'i"],
    [40, "%40'ı"],
    [50, "%50'si"],
    [60, "%60'ı"],
    [70, "%70'i"],
    [80, "%80'i"],
    [90, "%90'ı"],
    [100, "%100'ü"],
  ])('follows vowel harmony for %i', (percent, expected) => {
    expect(formatPercentPossessiveTr(percent)).toBe(expected);
  });
});
