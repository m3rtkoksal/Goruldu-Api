/** Strips links, emails and phone numbers. Dates like 12.06.2026 stay. */
export function redactLine(text: string): string {
  const stripped = text
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\bwww\.\S+/gi, '')
    .replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi, '')
    .replace(/\+?\d[\d\s().-]{8,}\d/g, (match) => {
      const digits = match.replace(/\D/g, '');
      if (digits.length < 10) {
        return match;
      }
      if (/^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(match.trim())) {
        return match;
      }
      return '';
    });
  return stripped.replace(/\s{2,}/g, ' ').trim();
}
