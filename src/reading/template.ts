import type { ReadingLineDto, ReadingPersonDto, ReadingRequestDto } from './dto/reading-request.dto.js';
import type {
  ReadingCaption,
  ReadingResponse,
  ReadingRole,
} from './dto/reading-response.dto.js';

/** Used when no AI key is set, or the model call fails. Behavior, not a percentage. */
export function templateReading(request: ReadingRequestDto): ReadingResponse {
  const turkish = request.locale === 'tr';
  const ranked = request.participants.toSorted(
    (left, right) => right.messages - left.messages,
  );
  const leader = ranked[0]?.name;
  const used = new Set<string>();
  const roles: ReadingRole[] = request.participants.map((person) => {
    const slot = roleFor(person, request, leader, turkish, used);
    used.add(slot.title);
    return { name: person.name, title: slot.title, line: slot.line };
  });

  const night =
    request.participants.reduce((sum, person) => sum + person.nightPercent, 0) /
    Math.max(1, request.participants.length);
  const captions: ReadingCaption[] = request.lines.map((line) => ({
    id: line.id,
    line: captionFor(line, turkish),
  }));

  return {
    source: 'template',
    vibeTitle: vibeTitle(request, night, turkish),
    vibeLine: vibeLine(request, turkish),
    roles,
    captions,
  };
}

function roleFor(
  person: ReadingPersonDto,
  request: ReadingRequestDto,
  leader: string | undefined,
  turkish: boolean,
  used: Set<string>,
): { title: string; line: string } {
  const own = request.lines.filter(
    (line) => line.name === person.name && line.text !== '…',
  );
  const fight = own.find((line) => line.kind === 'drama' && line.replyTo);
  const word = person.words?.find((item) => item.trim().length > 0);
  const candidates: { title: string; line: string }[] = [];
  if (fight?.replyTo) {
    candidates.push(
      turkish
        ? {
            title: `${fight.replyTo} ile hesap`,
            line: `${fight.replyTo} ile hesabı o soruyor.`,
          }
        : {
            title: `After ${fight.replyTo}`,
            line: `They are the one calling ${fight.replyTo} out.`,
          },
    );
  }
  if (word) {
    const shown = word.charAt(0).toLocaleUpperCase('tr') + word.slice(1);
    candidates.push(
      turkish
        ? { title: `${shown} diyen`, line: `Sohbette en çok «${word}» diyen o.` }
        : {
            title: `Says ${shown}`,
            line: `They are the one who keeps saying “${word}”.`,
          },
    );
  }
  if (person.name === leader) {
    candidates.push(
      turkish
        ? {
            title: 'Grubun spikeri',
            line: 'Sohbet onun cümlesiyle açılıyor, susunca da onunla kapanıyor.',
          }
        : {
            title: 'The announcer',
            line: 'The chat opens on their sentence and goes quiet when they do.',
          },
    );
  }
  if (person.nightPercent >= 15) {
    candidates.push(
      turkish
        ? {
            title: 'Gece vardiyası',
            line: 'Grup uyurken o hâlâ yazıyor.',
          }
        : {
            title: 'Night shift',
            line: 'They are still writing after the group has gone to sleep.',
          },
    );
  }
  if (person.avgReplyMinutes !== null && person.avgReplyMinutes <= 5) {
    candidates.push(
      turkish
        ? {
            title: 'Anında orada',
            line: 'Cevap, soru bitmeden yazılmış oluyor.',
          }
        : {
            title: 'Already there',
            line: 'The reply is written before the question has cooled.',
          },
    );
  }
  if (person.avgReplyMinutes !== null && person.avgReplyMinutes >= 45) {
    candidates.push(
      turkish
        ? {
            title: 'Geç gelen cevap',
            line: 'Cevap, soru soğuduktan sonra geliyor.',
          }
        : {
            title: 'Late reply',
            line: 'The answer arrives after the question has gone cold.',
          },
    );
  }
  if (person.sharePercent <= 8) {
    candidates.push(
      turkish
        ? {
            title: 'Sessiz ortak',
            line: 'Az yazar. Klik yine de onsuz kurulmaz.',
          }
        : {
            title: 'Quiet partner',
            line: 'They barely write, and the clique still does not form without them.',
          },
    );
  }
  candidates.push(
    turkish
      ? {
          title: 'Kendi halinde',
          line: 'Ortada durur, kavganın dışında kalır.',
        }
      : {
          title: 'Off to the side',
          line: 'They stay in the middle and out of the fight.',
        },
  );
  const open = candidates.find((slot) => !used.has(slot.title));
  if (open) return open;
  const last = candidates[candidates.length - 1];
  return { title: person.name, line: last?.line ?? person.name };
}

function captionFor(line: ReadingLineDto, turkish: boolean): string {
  if (line.text === '…') return '';
  if (line.kind === 'drama' && line.replyTo) {
    return turkish
      ? `${line.name}, ${line.replyTo} ile bunu kavgaya çeviriyor.`
      : `${line.name} turns this into a fight with ${line.replyTo}.`;
  }
  if (line.kind === 'drama') {
    return turkish
      ? `${line.name} burada sesi yükseltiyor.`
      : `${line.name} is the one raising their voice.`;
  }
  if (line.kind === 'moment') {
    return turkish
      ? `${line.name} bu cümlede kendini ele veriyor.`
      : `This is the line where ${line.name} gives themselves away.`;
  }
  if (line.kind === 'clique' && line.replyTo) {
    return turkish
      ? `${line.name} ile ${line.replyTo} burada birbirine dönmüş.`
      : `${line.name} and ${line.replyTo} are turned toward each other here.`;
  }
  if (line.kind === 'voice') {
    return turkish
      ? `${line.name}'ın asıl sesi bu satır.`
      : `This is the line ${line.name} actually sounds like.`;
  }
  return '';
}

function vibeTitle(
  request: ReadingRequestDto,
  night: number,
  turkish: boolean,
): string {
  const hasFight = request.lines.some((line) => line.kind === 'drama' && line.text !== '…');
  if (hasFight) return turkish ? 'Hesaplaşma grubu' : 'A settling of scores';
  if (night >= 15) return turkish ? 'Gece de açık' : 'Still open at night';
  return turkish ? 'Gündüz muhabbeti' : 'A daytime chat';
}

function vibeLine(request: ReadingRequestDto, turkish: boolean): string {
  const fight = request.lines.find((line) => line.kind === 'drama' && line.replyTo);
  if (fight?.replyTo) {
    return turkish
      ? `Konu ne açılırsa açılsın bir yerde ${fight.name} ile ${fight.replyTo} birbirine dönüyor.`
      : `Whatever the subject, it ends with ${fight.name} turned toward ${fight.replyTo}.`;
  }
  return turkish
    ? 'Az kişi, aynı birkaç konu, cevaplar birbirini kovalıyor.'
    : 'A few people, the same few subjects, replies chasing each other.';
}
