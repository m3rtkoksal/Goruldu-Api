import type { ReadingRequestDto } from './dto/reading-request.dto.js';
import type {
  ReadingCaption,
  ReadingResponse,
  ReadingRole,
} from './dto/reading-response.dto.js';

/** Used when no AI key is set, or the model call fails. Numbers only, no invented scene. */
export function templateReading(request: ReadingRequestDto): ReadingResponse {
  const ranked = request.participants.toSorted(
    (left, right) => right.messages - left.messages,
  );
  const leader = ranked[0]?.name;
  const night =
    request.participants.reduce(
      (sum, person) => sum + person.nightPercent,
      0,
    ) / Math.max(1, request.participants.length);

  const turkish = request.locale === 'tr';
  const roles: ReadingRole[] = request.participants.map((person) => ({
    name: person.name,
    title:
      person.name === leader
        ? turkish
          ? 'Grubun motoru'
          : 'The motor'
        : turkish
          ? 'Kadro'
          : 'The cast',
    line: turkish
      ? `Mesajların %${person.sharePercent}'i ondan.`
      : `${person.sharePercent}% of the messages are theirs.`,
  }));

  const captions: ReadingCaption[] = request.lines.map((line) => ({
    id: line.id,
    line: '',
  }));

  return {
    source: 'template',
    vibeTitle:
      night >= 15
        ? turkish
          ? 'Gece de yazar'
          : 'Writes at night'
        : turkish
          ? 'Gündüz grubu'
          : 'A daytime group',
    vibeLine: turkish
      ? `${request.chat.activeDays} günde ${request.chat.totalMessages} mesaj.`
      : `${request.chat.totalMessages} messages across ${request.chat.activeDays} days.`,
    roles,
    captions,
  };
}
