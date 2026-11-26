import {
  formatDurationEn as duration,
  formatNumberEn as num,
  pluralizeEn as count,
} from './format.js';
import type { TemplateSet } from './types.js';

export const EN_TEMPLATES: TemplateSet = {
  topTalker: [
    (v) =>
      `${count(v.messages, 'message')}, ${v.sharePercent}% of this chat. When the group goes quiet, they keep going.`,
    (v) =>
      `${v.sharePercent}% of the chat has their name on it. The count is ${count(v.messages, 'message')}.`,
    (v) =>
      `The chat's main character: ${count(v.messages, 'message')}. Everyone else is the supporting cast.`,
    (v) =>
      `${count(v.messages, 'message')} sent. The group did not ask for a sequel, and got one anyway.`,
  ],
  slowReplier: [
    (v) =>
      `Average reply time: ${duration(v.replyMinutes)}. Seen is instant. The answer takes the scenic route.`,
    (v) =>
      `A reply lands after ${duration(v.replyMinutes)}, on average. The notification has already given up.`,
    (v) =>
      `${duration(v.replyMinutes)} between reading and answering. The gap is the whole reply.`,
    (v) =>
      `Mean delay: ${duration(v.replyMinutes)}. Urgent news should not wait on this person.`,
  ],
  planBreaker: [
    (v) =>
      `${num(v.planBreaks)} plans cancelled. The group stopped saving them a seat.`,
    (v) =>
      `“Can't make it” shows up ${num(v.planBreaks)} times. The plan was the optional part.`,
    (v) =>
      `${num(v.planBreaks)} dropouts. Attendance is a rumor they keep personally disproving.`,
    (v) =>
      `Backed out ${num(v.planBreaks)} times. The calendar learned not to count on them.`,
  ],
  ghost: [
    (v) =>
      `${num(v.silenceDays)} days without a word. The chat carried on without a goodbye.`,
    (v) =>
      `Longest absence: ${num(v.silenceDays)} days. Then a return, with no explanation attached.`,
    (v) =>
      `${num(v.silenceDays)} days of silence in a row. The group kept the seat warm anyway.`,
    (v) =>
      `Vanished for ${num(v.silenceDays)} days. The record is the only announcement they made.`,
  ],
  nightOwl: [
    (v) =>
      `${v.nightPercent}% of their messages land between midnight and 4 a.m.`,
    (v) =>
      `Night shift, unpaid. ${v.nightPercent}% of what they write arrives after midnight.`,
    (v) =>
      `${v.nightPercent}% of their messages show up while the rest of the group is asleep.`,
    (v) =>
      `The chat's after-midnight regular. ${v.nightPercent}% of their lines land in that window.`,
  ],
  capsLock: [
    (v) =>
      `${num(v.capsCount)} messages written entirely in capitals. The volume is part of the text.`,
    (v) =>
      `Caps Lock stayed on for ${num(v.capsCount)} messages. Emphasis, according to them.`,
    (v) =>
      `${num(v.capsCount)} all-caps messages. No voice note required. The typing is loud enough.`,
    (v) =>
      `${num(v.capsCount)} messages with the capitals left on. Lowercase never got a turn.`,
  ],
  monologue: [
    (v) =>
      `${num(v.monologue)} messages in a row before anyone else got a word in.`,
    (v) =>
      `A run of ${num(v.monologue)} messages, unanswered. One speaker, many bubbles.`,
    (v) =>
      `${num(v.monologue)} messages back to back. A full sentence never fit in just one.`,
    (v) =>
      `${num(v.monologue)} in a row. The rest of the group was the audience for that stretch.`,
  ],
  drama: [
    (v) =>
      `${num(v.dramaCount)} messages carry “!!” or “??”. Ordinary news does not survive.`,
    (v) =>
      `Exclamation and question marks piled up in ${num(v.dramaCount)} messages.`,
    (v) =>
      `${num(v.dramaCount)} messages marked as breaking news, punctuation included.`,
    (v) =>
      `One mark is not enough. At least two show up in ${num(v.dramaCount)} messages.`,
  ],
  laugher: [
    (v) =>
      `${num(v.laughCount)} messages that are only laughter. The joke got a full reply anyway.`,
    (v) =>
      `Laughed in writing ${num(v.laughCount)} times. The group's most reliable audience.`,
    (v) =>
      `${num(v.laughCount)} laughing messages. The punchline was optional. The “haha” was not.`,
    (v) =>
      `${num(v.laughCount)} times the reply was just laughter. They are the laugh track.`,
  ],
  media: [
    (v) =>
      `${num(v.mediaCount)} photos, videos and stickers. Typing was the option they skipped.`,
    (v) =>
      `${num(v.mediaCount)} media messages. A sentence would have been shorter. They sent the file.`,
    (v) =>
      `The group's archive: ${num(v.mediaCount)} photos, videos and stickers, and counting.`,
    (v) =>
      `${num(v.mediaCount)} files dropped in the chat. Storage pressure has a name now.`,
  ],
  quiet: [
    (v) =>
      `${v.sharePercent}% of the messages. On the member list, barely in the conversation.`,
    (v) =>
      `Share of the chat: ${v.sharePercent}%. Reads the thread. Leaves it untouched.`,
    (v) =>
      `${v.sharePercent}% and no more. Present, and careful not to leave a trace.`,
    (v) =>
      `Total contribution: ${v.sharePercent}%. The rest is listening.`,
  ],
  average: [
    (v) =>
      `${count(v.messages, 'message')}, right in the middle. No record and no disappearance.`,
    (v) =>
      `Steady at ${count(v.messages, 'message')}. Nothing spikes, nothing goes missing.`,
    (v) =>
      `${count(v.messages, 'message')} and no standout stat. The even one in the group.`,
    (v) =>
      `No extremes on the sheet. ${count(v.messages, 'message')}, then they stop.`,
  ],
};
