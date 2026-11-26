const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const DAYS_FROM_MINUTES = 2 * MINUTES_PER_DAY;

function groupThousands(value: number, separator: string): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

type DurationUnit = 'minute' | 'hour' | 'day';

function splitDuration(minutes: number): {
  amount: number;
  unit: DurationUnit;
} {
  if (minutes < MINUTES_PER_HOUR) {
    return { amount: minutes, unit: 'minute' };
  }
  if (minutes < DAYS_FROM_MINUTES) {
    return { amount: Math.round(minutes / MINUTES_PER_HOUR), unit: 'hour' };
  }
  return { amount: Math.round(minutes / MINUTES_PER_DAY), unit: 'day' };
}

export function formatNumberTr(value: number): string {
  return groupThousands(value, '.');
}

export function formatNumberEn(value: number): string {
  return groupThousands(value, ',');
}

const DURATION_UNITS_TR: Record<DurationUnit, string> = {
  minute: 'dakika',
  hour: 'saat',
  day: 'gün',
};

export function formatDurationTr(minutes: number): string {
  const { amount, unit } = splitDuration(minutes);
  return `${formatNumberTr(amount)} ${DURATION_UNITS_TR[unit]}`;
}

export function formatDurationEn(minutes: number): string {
  const { amount, unit } = splitDuration(minutes);
  return pluralizeEn(amount, unit);
}

export function pluralizeEn(count: number, noun: string): string {
  return `${formatNumberEn(count)} ${noun}${count === 1 ? '' : 's'}`;
}

// Possessive suffix by the spoken form of the number: "yüzde otuz sekiz-i",
// "yüzde yirmi üç-ü", "yüzde kırk-ı". Indexed by the last digit and by the tens.
const POSSESSIVE_BY_LAST_DIGIT = [
  '',
  'i',
  'si',
  'ü',
  'ü',
  'i',
  'sı',
  'si',
  'i',
  'u',
];
const POSSESSIVE_BY_TENS = [
  'ı',
  'u',
  'si',
  'u',
  'ı',
  'si',
  'ı',
  'i',
  'i',
  'ı',
  'ü',
];

/** "%38'i", "%23'ü", "%40'ı": a percentage as the subject of a Turkish sentence. */
export function formatPercentPossessiveTr(percent: number): string {
  const lastDigit = percent % 10;
  const suffix =
    lastDigit === 0
      ? POSSESSIVE_BY_TENS[Math.floor(percent / 10)]
      : POSSESSIVE_BY_LAST_DIGIT[lastDigit];
  return `%${percent}'${suffix}`;
}
