import {
  formatDurationEn as duration,
  formatNumberEn as num,
  pluralizeEn as count,
} from './format.js';
import type { TemplateSet } from './types.js';

export const EN_TEMPLATES: TemplateSet = {
  topTalker: [
    (v) =>
      `Thinks this group is a podcast. ${count(v.messages, 'episode')} out, zero subscribers.`,
    (v) =>
      `Owns ${v.sharePercent}% of this chat. Biggest shareholder, and the only one who shows up to the meetings.`,
    (v) =>
      `${count(v.messages, 'message')}. Treats the group chat like a personal diary that occasionally talks back.`,
    (v) =>
      `Types every thought that comes to mind, and a few that don't. Evidence: ${count(v.messages, 'message')}.`,
  ],
  slowReplier: [
    (v) =>
      `Asking them a question is like sending a message in a bottle. It washes ashore about ${duration(v.replyMinutes)} later.`,
    (v) =>
      `Average reply time: ${duration(v.replyMinutes)}. Parcels arrive faster, and those come with tracking.`,
    (v) =>
      `Considers “seen” a complete answer. The written version follows about ${duration(v.replyMinutes)} later.`,
    (v) =>
      `Replies after ${duration(v.replyMinutes)} on average. If it's urgent, send a letter. It'll get there first.`,
  ],
  planBreaker: [
    (v) =>
      `Bailed on ${num(v.planBreaks)} plans. Doesn't own a calendar, just a collection of excuses.`,
    (v) =>
      `Wrote “can't make it” ${num(v.planBreaks)} times. Inviting them is like trusting the weather forecast.`,
    (v) =>
      `“This time I'm definitely coming” has now been proven wrong ${num(v.planBreaks)} times.`,
    (v) =>
      `Something came up at the last minute ${num(v.planBreaks)} times. Nobody has ever found out what.`,
  ],
  ghost: [
    (v) =>
      `Went ${num(v.silenceDays)} days without a word. The group was about to put up missing posters.`,
    (v) =>
      `Vanished for ${num(v.silenceDays)} days, then came back with “what did I miss” like nothing happened.`,
    (v) =>
      `Longest silence: ${num(v.silenceDays)} days. Even hibernating bears check in more often.`,
    (v) =>
      `${num(v.silenceDays)} days of silence in a row. On holiday or just tired of us? Still waiting for a statement.`,
  ],
  nightOwl: [
    () => 'Texts at 2 a.m. because nobody is awake to disagree.',
    (v) =>
      `${v.nightPercent}% of their messages land after midnight. That explains the silence every morning.`,
    (v) =>
      `The group's night watch. ${v.nightPercent}% of their messages were sent while everyone else slept. Still no overtime pay.`,
    (v) =>
      `Even the owls are saying “go to bed”. ${v.nightPercent}% of their messages arrive between midnight and 4 a.m.`,
  ],
  capsLock: [
    (v) =>
      `${num(v.capsCount)} messages in ALL CAPS. Claims to be calm. The keyboard disagrees.`,
    (v) =>
      `Left Caps Lock on for ${num(v.capsCount)} messages. Not shouting, apparently. Just emphasizing.`,
    (v) =>
      `${num(v.capsCount)} messages written entirely in capitals. No need for voice notes, the typing is loud enough.`,
    (v) =>
      `Doesn't trust lowercase letters. We heard all ${num(v.capsCount)} of those messages through the screen.`,
  ],
  monologue: [
    (v) =>
      `${num(v.monologue)} messages in a row with nobody else writing. That's not a chat, that's a TED talk.`,
    (v) =>
      `Sent ${num(v.monologue)} messages back to back without a single reply. Technically a conversation, with one participant.`,
    (v) =>
      `${num(v.monologue)} messages in a row. Has never once fit a full sentence into a single message.`,
    (v) =>
      `${num(v.monologue)} messages in one go. Somewhere, a phone put itself on silent in self-defense.`,
  ],
  drama: [
    (v) =>
      `${num(v.dramaCount)} messages with “!!” or “??”. In their world there is no such thing as ordinary news.`,
    (v) =>
      `Stacked up exclamation and question marks in ${num(v.dramaCount)} messages. The punctuation is about to unionize.`,
    (v) =>
      `Everything is breaking news. An archive of ${num(v.dramaCount)} “!!” and “??” messages backs this up.`,
    (v) =>
      `One exclamation mark is never enough. Used at least two in ${num(v.dramaCount)} messages, just to be safe.`,
  ],
  laugher: [
    (v) =>
      `${num(v.laughCount)} messages that are pure laughter. Either this group is hilarious or there's a cat on that keyboard.`,
    (v) =>
      `The group's most loyal audience. Laughed at even the worst jokes, ${num(v.laughCount)} times and counting.`,
    (v) =>
      `Typed “hahaha” ${num(v.laughCount)} times. We suspect not a single facial muscle moved.`,
    (v) =>
      `Doesn't tell jokes, just laughs at them. ${num(v.laughCount)} laughing messages make them the group's laugh track.`,
  ],
  media: [
    (v) =>
      `Sent ${num(v.mediaCount)} photos, videos and stickers. If your phone storage is full, now you know why.`,
    (v) =>
      `Too lazy to type, never too lazy to send. ${num(v.mediaCount)} media messages make them the group's archivist.`,
    (v) =>
      `${num(v.mediaCount)} media messages. Why use one sentence when three stickers and a video will do?`,
    (v) =>
      `Treats the group as personal cloud storage. ${num(v.mediaCount)} files uploaded so far.`,
  ],
  quiet: [
    (v) =>
      `Rumored to be in this group. The only evidence we have is ${v.sharePercent}% of the messages.`,
    (v) =>
      `The group's silent partner, holding ${v.sharePercent}% of the chat. Reads everything, gets involved in nothing.`,
    () =>
      'Writes little, reads everything. Possibly the most dangerous member of the group.',
    (v) =>
      `Total contribution: ${v.sharePercent}%. Not chatting, just observing. Nobody knows who gets the report.`,
  ],
  average: [
    () =>
      'Nothing in the stats stands out. The jury settled on “most consistent member of the group”.',
    (v) =>
      `Perfectly balanced at ${count(v.messages, 'message')}. No drama, no disappearing acts. Suspiciously well adjusted.`,
    () =>
      'We looked for something to tease and found nothing. Being this normal is the suspicious part.',
    (v) =>
      `The group's insurance policy. While everyone else spirals, they keep calm and carry on: ${count(v.messages, 'message')} so far.`,
    (v) =>
      `No records, no incidents. With ${count(v.messages, 'message')}, the least problematic member. For now.`,
  ],
};
