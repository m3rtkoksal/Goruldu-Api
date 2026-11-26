#!/usr/bin/env python3
"""Writes the small hand-authored fixtures. They cover the format edge cases."""
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "fixtures")
M = "\u200e"  # left-to-right mark that iOS puts before system and media lines
N = "\u202f"  # narrow no-break space that newer exports put before AM/PM

IOS_TR = f"""[02.03.2026 21:58:10] Ev Arkadaşları: {M}Mesajlar ve aramalar uçtan uca şifrelidir. Bu sohbetin dışındaki hiç kimse, WhatsApp bile okuyamaz veya dinleyemez.
[02.03.2026 21:58:10] Ayşe: {M}"Ev Arkadaşları" grubunu oluşturdunuz
[02.03.2026 22:01:44] Ayşe: selam millet, fatura geldi
[02.03.2026 22:02:03] Mehmet Yılmaz: kaç lira?
[02.03.2026 22:02:40] Ayşe: 1.240 lira
kişi başı 413
elden verin lütfen
[02.03.2026 22:03:15] Mehmet Yılmaz: tamam yarın veririm
[02.03.2026 22:05:02] {M}Ayşe: {M}görüntü dahil edilmedi
[03.03.2026 01:12:30] ‪+90 532 111 22 33‬: uyuyan var mı
[03.03.2026 01:13:05] ‪+90 532 111 22 33‬: IŞIKLARI KAPATIN
[03.03.2026 01:14:41] ‪+90 532 111 22 33‬: KAPI AÇIK KALMIŞ
[03.03.2026 01:15:00] ‪+90 532 111 22 33‬: KİM BIRAKTI BUNU
[03.03.2026 08:30:12] Ayşe: ben değilim!!
[03.03.2026 08:31:00] Mehmet Yılmaz: sjsjsjsj ben de değilim
[03.03.2026 08:31:45] Mehmet Yılmaz: Bu mesaj silindi.
[03.03.2026 08:40:09] Ayşe: akşam yemek yapıyorum, geliyor musunuz?
[03.03.2026 14:55:31] Mehmet Yılmaz: ben gelemiyorum, mesaim var
[03.03.2026 19:20:00] ‪+90 532 111 22 33‬: ben geliyorum
[03.03.2026 19:21:10] Ayşe: tamam, saat: 20.00
[03.03.2026 19:21:30] Ayşe: tarif burada https://yemek.example.com/tarif/tamam-tamam-tamam
[04.03.2026 00:05:00] ‪+90 532 111 22 33‬: yemek çok iyiydi {M}<Bu mesaj düzenlendi>
[04.03.2026 00:06:20] Ayşe: afiyet olsun
[04.03.2026 00:07:00] Mehmet Yılmaz: bana da ayırdınız mı??
[04.03.2026 00:07:30] Ayşe: ayırdık ayırdık
[13.03.2026 18:00:00] Mehmet Yılmaz: bu hafta sonu plan var mı
[13.03.2026 18:04:00] Ayşe: Mehmet’in doğum günü, pasta alalım
[13.03.2026 18:05:00] Mehmet Yılmaz: {M}çıkartma dahil edilmedi
[13.03.2026 23:59:59] Ayşe: tamam pasta bende
[14.03.2026 03:59:00] ‪+90 532 111 22 33‬: gece gece pasta yedim
[14.03.2026 04:00:00] ‪+90 532 111 22 33‬: pasta bitti
[14.03.2026 09:10:00] Mehmet Yılmaz: iptal o zaman, gelemem
[14.03.2026 09:11:00] Ayşe: hahaha tamam
"""

ANDROID_EN_US = f"""1/9/26, 9:02{N}AM - Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them. Learn more.
1/9/26, 9:02{N}AM - Alice: morning! are we still on for friday?
1/9/26, 9:15{N}AM - Bob: yes, 7pm works
1/9/26, 9:16{N}AM - Alice: great
1/9/26, 12:00{N}PM - Bob: <Media omitted>
1/9/26, 12:01{N}PM - Alice: I CAN'T BELIEVE IT
1/9/26, 12:02{N}PM - Alice: IS THAT REAL
1/9/26, 12:03{N}PM - Bob: hahaha yes
1/10/26, 12:05{N}AM - Bob: still awake?
1/10/26, 12:06{N}AM - Bob: can't sleep
1/10/26, 12:30{N}AM - Bob: watching the game again
1/10/26, 7:45{N}AM - Alice: you need help \U0001F602
1/10/26, 7:46{N}AM - Alice: This message was deleted
1/11/26, 6:10{N}PM - Bob: You deleted this message
1/11/26, 6:12{N}PM - Bob: about friday... I can't make it
1/11/26, 6:20{N}PM - Alice: what?!
1/11/26, 6:21{N}PM - Alice: THIS IS THE THIRD TIME
1/11/26, 6:22{N}PM - Alice: seriously??
1/12/26, 10:00{N}AM - Bob: sorry sorry
I will make it up to you
promise
1/12/26, 10:05{N}AM - Alice: fine <This message was edited>
1/12/26, 10:06{N}AM - Alice: saturday then
2/1/26, 8:00{N}PM - Bob: saturday worked, thanks
2/1/26, 8:01{N}PM - Alice: it was fun
2/1/26, 8:02{N}PM - Bob: game again next saturday
2/1/26, 8:03{N}PM - Alice: sure, game night
2/1/26, 11:59{N}PM - Bob: IMG-20260201-WA0003.jpg (file attached)
"""

IOS_EN_GB = f"""[09/01/2026, 18:30:00] Book Club: {M}Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them.
[09/01/2026, 18:31:02] Priya: has everyone finished the book
[09/01/2026, 18:33:40] Tom: nearly, two chapters left
[09/01/2026, 18:34:05] Priya: {M}image omitted
[09/01/2026, 18:40:11] Hannah: finished it last night
[09/01/2026, 18:41:00] Hannah: the ending though
[10/01/2026, 09:00:00] Tom: no spoilers please
[10/01/2026, 09:02:13] Priya: no spoilers, promise
[10/01/2026, 21:15:00] Hannah: where are we meeting
[10/01/2026, 21:16:30] Priya: my place, thursday
[11/01/2026, 02:10:00] Tom: finished the book, could not stop
[11/01/2026, 02:11:00] Tom: wow
[11/01/2026, 08:00:00] Hannah: told you
[11/01/2026, 08:05:00] Priya: thursday at seven then
[12/01/2026, 19:00:00] Tom: I cant come thursday, work thing
[12/01/2026, 19:03:00] Hannah: again!!
[12/01/2026, 19:04:00] Priya: friday instead?
[12/01/2026, 19:10:00] Tom: friday works
[01/02/2026, 10:00:00] Priya: next book suggestions
[01/02/2026, 10:20:00] Hannah: something shorter this time
[01/02/2026, 10:21:00] Tom: agreed, shorter book
[01/02/2026, 10:25:00] Priya: {M}<attached: 00000021-PHOTO-2026-02-01-10-25-00.jpg>
[01/02/2026, 10:26:00] Priya: this one, thursday the twelfth
"""

NOT_A_CHAT = """Alışveriş listesi
- süt
- ekmek
- 2 kg domates
Saat 18:30 - market kapanmadan git
"""

TOO_SHORT = """26.11.2026 22:14 - Burak: selam
26.11.2026 22:15 - Deniz: selam
26.11.2026 22:16 - Burak: naber
"""

for name, content in (
    ("ios-tr.txt", IOS_TR),
    ("android-en-us.txt", ANDROID_EN_US),
    ("ios-en-gb.txt", IOS_EN_GB),
    ("not-a-chat.txt", NOT_A_CHAT),
    ("too-short.txt", TOO_SHORT),
):
    with open(os.path.join(OUT, name), "w", encoding="utf-8", newline="") as handle:
        if name == "ios-tr.txt":
            content = "\ufeff" + content.replace("\n", "\r\n")
        handle.write(content)
