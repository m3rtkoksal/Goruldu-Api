import { redactLine } from '../src/reading/redact.js';

describe('redactLine', () => {
  it('removes links, emails and phone numbers', () => {
    const cleaned = redactLine(
      'ara +90 532 111 22 33 veya mert@example.com https://example.com/a bak',
    );
    expect(cleaned).not.toContain('532');
    expect(cleaned).not.toContain('@');
    expect(cleaned).not.toContain('http');
    expect(cleaned).toContain('ara');
  });

  it('keeps a date', () => {
    expect(redactLine('12.06.2026 akşam')).toBe('12.06.2026 akşam');
  });
});
