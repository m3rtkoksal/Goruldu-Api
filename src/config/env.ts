export function readString(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function readPositiveInt(
  value: string | undefined,
  fallback: number,
): number {
  const text = readString(value);
  if (text === undefined || !/^\d+$/.test(text)) {
    return fallback;
  }
  const parsed = Number(text);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}
