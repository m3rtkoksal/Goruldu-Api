#!/usr/bin/env python3
"""Reference implementation of the Görüldü report rules (see KARNE-KURALLARI.md).

Usage: report.py <export.txt> [title]   -> prints the report JSON
The Swift and Kotlin engines must produce exactly this output for every fixture.
"""
import json
import os
import re
import sys
from datetime import datetime

BIDI = set("\u200e\u200f\u202a\u202b\u202c\u202d\u202e\u2066\u2067\u2068\u2069\ufeff")
DATE = r"(\d{1,2})[./-](\d{1,2})[./-](\d{2,4}),? (\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?: ?([AaPp]\.?[Mm]\.?|ÖÖ|ÖS))?"
IOS_HEADER = re.compile(r"^\[" + DATE + r"\] (.*)$")
ANDROID_HEADER = re.compile(r"^" + DATE + r" - (.*)$")

MEDIA_EXACT = {
    "<medya dahil edilmedi>", "<media omitted>", "null",
    "görüntü dahil edilmedi", "video dahil edilmedi", "ses dahil edilmedi",
    "çıkartma dahil edilmedi", "gif dahil edilmedi", "belge dahil edilmedi",
    "kişi kartı dahil edilmedi",
    "image omitted", "video omitted", "audio omitted", "sticker omitted",
    "gif omitted", "document omitted", "contact card omitted",
}
MEDIA_PREFIXES = ("<ekli: ", "<attached: ")
MEDIA_SUFFIXES = ("(dosya ekli)", "(file attached)")
DELETED_EXACT = {
    "bu mesaj silindi", "bu mesajı sildiniz",
    "this message was deleted", "you deleted this message",
}
SYSTEM_CONTAINS = ("uçtan uca şifreli", "end-to-end encrypted")
EDITED_SUFFIXES = ("<bu mesaj düzenlendi>", "<this message was edited>")
PLAN_PHRASES = (
    "gelemiyorum", "gelemem", "gelemicem", "gelemiycem", "gelemeyeceğim",
    "gelemiyoruz", "gelemeyiz", "iptal",
    "can't come", "cant come", "can't make it", "cant make it",
)
DRAMA_MARKS = ("!!", "??", "?!", "!?")
LAUGH_EMOJI = ("\U0001F602", "\U0001F923")
LAUGH_PARTS = ("haha", "hehe", "ahah", "jaja")
VOWELS = set("aeiouyıöü")

MAX_SENDER_LENGTH = 50
MIN_MESSAGES = 20
REPLY_WINDOW_SECONDS = 72 * 3600
SLOW_REPLY_SECONDS = 6 * 3600
REPLY_MIN_COUNT = 3
REPLY_ELIGIBLE_COUNT = 10
NIGHT_ELIGIBLE_MESSAGES = 20
NIGHT_END_HOUR = 4
TOP_WORDS = 5
MIN_WORD_LENGTH = 3
MIN_WORD_COUNT = 2
KEYSMASH_MIN_LENGTH = 6
KEYSMASH_LONG_LENGTH = 8

AWARDS = (
    # id, participant field, threshold, premium
    ("planBreaker", "planBreaks", 2, False),
    ("ghost", "longestSilenceDays", 7, False),
    ("capsLock", "capsCount", 3, False),
    ("monologue", "longestMonologue", 5, True),
    ("drama", "dramaCount", 3, True),
    ("mediaSpammer", "mediaCount", 5, True),
    ("laugher", "laughCount", 3, True),
)


class ReportError(Exception):
    """code is 'unrecognized' or 'tooShort'."""

    def __init__(self, code):
        super().__init__(code)
        self.code = code


def strip_bidi(text):
    return "".join(ch for ch in text if ch not in BIDI)


def lower(text, turkish):
    text = text.replace("İ", "i").replace("’", "'")
    if turkish:
        text = text.replace("I", "ı")
    return text.lower()


def is_token_char(ch):
    code = ord(ch)
    return (
        0x61 <= code <= 0x7A
        or 0xDF <= code <= 0xF6
        or 0xF8 <= code <= 0xFF
        or 0x100 <= code <= 0x17F
    )


def tokens(lowered):
    """Tokens of an already lowered text. URL chunks are skipped."""
    result = []
    for chunk in re.split(r"[ \n\t]", lowered):
        if chunk.startswith(("http://", "https://", "www.")):
            continue
        current = []
        for ch in chunk:
            if is_token_char(ch):
                current.append(ch)
            elif current:
                result.append("".join(current))
                current = []
        if current:
            result.append("".join(current))
    return result


def chat_title(file_name):
    name = os.path.basename(file_name)
    for ext in (".txt", ".zip"):
        if name.lower().endswith(ext):
            name = name[: -len(ext)]
    name = name.strip()
    low = name.lower()
    for prefix in ("whatsapp chat with ", "whatsapp chat - ", "whatsapp sohbeti - "):
        if low.startswith(prefix):
            return name[len(prefix):].strip()
    suffix = " ile whatsapp sohbeti"
    if low.endswith(suffix):
        return name[: -len(suffix)].strip()
    if low == "_chat":
        return ""
    return name


def parse(text):
    """Returns a list of dicts: sender, time, kind (text|media|deleted), text."""
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = text.replace("\u202f", " ").replace("\u00a0", " ")
    raw = []  # (date parts, rest) for headers, or a plain string for continuations
    for line in text.split("\n"):
        start = 0
        while start < len(line) and line[start] in BIDI:
            start += 1
        candidate = line[start:]
        match = IOS_HEADER.match(candidate) or ANDROID_HEADER.match(candidate)
        if match:
            raw.append(match.groups())
        else:
            raw.append(strip_bidi(line))

    headers = [item for item in raw if isinstance(item, tuple)]
    if not headers:
        raise ReportError("unrecognized")
    day_first = decide_day_first(headers)

    messages = []
    current = None
    for item in raw:
        if not isinstance(item, tuple):
            if current is not None:
                current["text"] += "\n" + item
            continue
        current = None
        when = to_datetime(item, day_first)
        rest = item[7]
        split = rest.find(": ")
        if when is None or split < 0:
            continue
        sender = strip_bidi(rest[:split]).strip()
        body = rest[split + 2:]
        if not sender or len(sender) > MAX_SENDER_LENGTH:
            continue
        marked = body.lstrip(" ").startswith("\u200e")
        current = {"sender": sender, "time": when, "text": strip_bidi(body), "marked": marked}
        messages.append(current)

    result = []
    for message in messages:
        body = message["text"].strip()
        low = lower(body, False)
        for suffix in EDITED_SUFFIXES:
            if low.endswith(suffix):
                body = body[: -len(suffix)].strip()
                low = lower(body, False)
        probe = low.rstrip(".")
        if probe in MEDIA_EXACT or probe.startswith(MEDIA_PREFIXES) or probe.endswith(MEDIA_SUFFIXES):
            kind = "media"
        elif probe in DELETED_EXACT:
            kind = "deleted"
        elif message["marked"] or any(part in low for part in SYSTEM_CONTAINS):
            continue
        else:
            kind = "text"
        result.append({"sender": message["sender"], "time": message["time"], "kind": kind, "text": body})
    if not result:
        raise ReportError("unrecognized")
    return result


def decide_day_first(headers):
    if any(int(h[0]) > 12 for h in headers):
        return True
    if any(int(h[1]) > 12 for h in headers):
        return False

    def inversions(day_first):
        count = 0
        previous = None
        for header in headers:
            when = to_datetime(header, day_first)
            if when is None:
                continue
            if previous is not None and when < previous:
                count += 1
            previous = when
        return count

    return inversions(True) <= inversions(False)


def to_datetime(header, day_first):
    a, b, year, hour, minute, second, meridiem = header[:7]
    day, month = (int(a), int(b)) if day_first else (int(b), int(a))
    year = int(year)
    if year < 100:
        year += 2000
    hour = int(hour)
    if meridiem:
        is_pm = meridiem == "ÖS" or meridiem[0] in "Pp"
        if hour == 12:
            hour = 12 if is_pm else 0
        elif is_pm:
            hour += 12
    try:
        return datetime(year, month, day, hour, int(minute), int(second or 0))
    except ValueError:
        return None


def round_div(numerator, denominator):
    """Integer division rounding half up, for non-negative values."""
    return (2 * numerator + denominator) // (2 * denominator)


def is_keysmash(token):
    """Random keyboard laughter such as "sjsjsj" or "asdfghjkl"."""
    vowels = sum(1 for ch in token if ch in VOWELS)
    if vowels == 0:
        return len(token) >= KEYSMASH_MIN_LENGTH
    return len(token) >= KEYSMASH_LONG_LENGTH and vowels * 4 < len(token)


def build_report(messages, title, stopwords):
    people = {}
    order = []
    for message in messages:
        name = message["sender"]
        if name not in people:
            people[name] = {
                "name": name, "messages": 0, "replySeconds": 0, "replyCount": 0, "slowReplies": 0,
                "night": 0, "hours": [0] * 24, "capsCount": 0, "mediaCount": 0, "planBreaks": 0,
                "dramaCount": 0, "laughCount": 0, "longestMonologue": 0, "dates": [],
            }
            order.append(name)
    if len(messages) < MIN_MESSAGES or len(order) < 2:
        raise ReportError("tooShort")

    text_messages = [m for m in messages if m["kind"] == "text"]
    turkish_chars = sum(1 for m in text_messages for ch in m["text"] if ch in "ığşİĞŞ")
    turkish = turkish_chars >= 3 and turkish_chars * 50 >= len(text_messages)

    word_counts = {}
    run_sender, run_length = None, 0
    for index, message in enumerate(messages):
        person = people[message["sender"]]
        person["messages"] += 1
        hour = message["time"].hour
        person["hours"][hour] += 1
        if hour < NIGHT_END_HOUR:
            person["night"] += 1
        day = message["time"].date()
        if not person["dates"] or person["dates"][-1] != day:
            person["dates"].append(day)

        if message["sender"] == run_sender:
            run_length += 1
        else:
            run_sender, run_length = message["sender"], 1
        person["longestMonologue"] = max(person["longestMonologue"], run_length)

        if index > 0 and messages[index - 1]["sender"] != message["sender"]:
            delay = int((message["time"] - messages[index - 1]["time"]).total_seconds())
            if 0 <= delay <= REPLY_WINDOW_SECONDS:
                person["replySeconds"] += delay
                person["replyCount"] += 1
                if delay >= SLOW_REPLY_SECONDS:
                    person["slowReplies"] += 1

        if message["kind"] == "media":
            person["mediaCount"] += 1
        if message["kind"] != "text":
            continue

        body = message["text"]
        lowered = lower(body, turkish)
        upper = lower_count = 0
        for ch in body:
            low_ch = lower(ch, turkish)
            if low_ch != ch and is_token_char(low_ch[0]):
                upper += 1
            elif is_token_char(ch):
                lower_count += 1
        if upper >= 5 and lower_count == 0:
            person["capsCount"] += 1
        if any(phrase in lowered for phrase in PLAN_PHRASES):
            person["planBreaks"] += 1
        if any(mark in body for mark in DRAMA_MARKS):
            person["dramaCount"] += 1
        message_tokens = tokens(lowered)
        if (
            any(emoji in body for emoji in LAUGH_EMOJI)
            or any(part in lowered for part in LAUGH_PARTS)
            or any(is_keysmash(token) for token in message_tokens)
        ):
            person["laughCount"] += 1
        for token in message_tokens:
            if len(token) >= MIN_WORD_LENGTH and token not in stopwords:
                word_counts[token] = word_counts.get(token, 0) + 1

    total = len(messages)
    last_day = max(m["time"] for m in messages).date()
    first_day = min(m["time"] for m in messages).date()
    active_days = len({m["time"].date() for m in messages})

    ranked = sorted(order, key=lambda name: -people[name]["messages"])  # stable: ties keep first appearance
    participants = []
    for name in ranked:
        person = people[name]
        dates = sorted(set(person["dates"]))
        silence = (last_day - dates[-1]).days
        for earlier, later in zip(dates, dates[1:]):
            silence = max(silence, (later - earlier).days - 1)
        participants.append({
            "name": name,
            "messages": person["messages"],
            "sharePercent": round_div(person["messages"] * 100, total),
            "avgReplyMinutes": (
                round_div(person["replySeconds"], person["replyCount"] * 60)
                if person["replyCount"] >= REPLY_MIN_COUNT else None
            ),
            "replyCount": person["replyCount"],
            "slowReplies": person["slowReplies"],
            "nightPercent": round_div(person["night"] * 100, person["messages"]),
            "capsCount": person["capsCount"],
            "mediaCount": person["mediaCount"],
            "longestSilenceDays": silence,
            "longestMonologue": person["longestMonologue"],
            "planBreaks": person["planBreaks"],
            "dramaCount": person["dramaCount"],
            "laughCount": person["laughCount"],
        })

    # Slow replier: highest average among eligible people; ties go to the earlier one in `participants`.
    eligible = [p for p in participants if p["replyCount"] >= REPLY_ELIGIBLE_COUNT]
    if len(eligible) < 2:
        eligible = [p for p in participants if p["replyCount"] >= REPLY_MIN_COUNT]
    slow_replier = None
    if eligible:
        slowest = eligible[0]
        for candidate in eligible[1:]:
            if candidate["avgReplyMinutes"] > slowest["avgReplyMinutes"]:
                slowest = candidate
        others = [p for p in eligible if p is not slowest]
        fastest = None
        for candidate in others:
            if fastest is None or candidate["avgReplyMinutes"] < fastest["avgReplyMinutes"]:
                fastest = candidate
        slow_replier = {
            "name": slowest["name"],
            "avgReplyMinutes": slowest["avgReplyMinutes"],
            "slowReplies": slowest["slowReplies"],
            "fastestName": fastest["name"] if fastest else None,
            "fastestAvgReplyMinutes": fastest["avgReplyMinutes"] if fastest else None,
        }

    # Night owl: highest share of messages between 00:00 and 04:00.
    night_pool = [name for name in ranked if people[name]["messages"] >= NIGHT_ELIGIBLE_MESSAGES] or ranked
    owl = night_pool[0]
    for name in night_pool[1:]:
        if people[name]["night"] * people[owl]["messages"] > people[owl]["night"] * people[name]["messages"]:
            owl = name
    night_owl = None
    if people[owl]["night"] > 0:
        hours = people[owl]["hours"]
        night_owl = {
            "name": owl,
            "nightPercent": round_div(people[owl]["night"] * 100, people[owl]["messages"]),
            "peakHour": hours.index(max(hours)),
            "hours": hours,
        }

    words = sorted(
        ((word, count) for word, count in word_counts.items() if count >= MIN_WORD_COUNT),
        key=lambda item: (-item[1], item[0]),
    )[:TOP_WORDS]

    awards = []
    for award_id, field, threshold, premium in AWARDS:
        winner = participants[0]
        for candidate in participants[1:]:
            if candidate[field] > winner[field]:
                winner = candidate
        if winner[field] >= threshold:
            awards.append({"id": award_id, "name": winner["name"], "value": winner[field], "premium": premium})

    return {
        "title": title,
        "turkish": turkish,
        "totalMessages": total,
        "participantCount": len(participants),
        "activeDays": active_days,
        "firstDate": first_day.isoformat(),
        "lastDate": last_day.isoformat(),
        "participants": participants,
        "talker": {
            "name": participants[0]["name"],
            "messages": participants[0]["messages"],
            "sharePercent": participants[0]["sharePercent"],
        },
        "slowReplier": slow_replier,
        "nightOwl": night_owl,
        "topWords": [{"word": word, "count": count} for word, count in words],
        "awards": awards,
    }


def load_stopwords():
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "stopwords.txt")
    with open(path, encoding="utf-8") as handle:
        return {line.strip() for line in handle if line.strip()}


def report_for_file(path, title=None):
    with open(path, encoding="utf-8-sig") as handle:
        text = handle.read()
    return build_report(parse(text), chat_title(path) if title is None else title, load_stopwords())


if __name__ == "__main__":
    try:
        output = report_for_file(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
    except ReportError as error:
        output = {"error": error.code}
    print(json.dumps(output, ensure_ascii=False, indent=2))
