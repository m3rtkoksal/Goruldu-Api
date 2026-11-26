#!/usr/bin/env python3
"""Generates the synthetic "Lise Tayfa" export used as a fixture and as the in-app sample chat.

Output is Android Turkish format. The seed is fixed, so the file is reproducible.
"""
import random
import sys
from datetime import datetime, timedelta

rng = random.Random(20261126)

COMMON = [
    "kanka", "aynen", "tamam", "aynen kanka", "tamam kanka", "nerdesiniz", "geliyorum", "kanka nerdesiniz",
    "ben geliyorum", "olur", "bence de", "aynen öyle", "kanka ciddi misin", "tamam hallederiz", "yok artık",
    "kanka bu akşam ne yapıyoruz", "akşam maç var", "kim geliyor", "ben varım", "saat kaçta", "kanka geç kalma",
    "tamam o zaman", "aynen aynen", "bi dakika", "şaka mı bu", "kanka bak ne buldum", "haftasonu ne yapıyoruz",
    "kanka sınav ne zaman", "valla bilmiyorum", "tamam ben hallederim", "nerdesiniz ya", "yoldayım geliyorum",
    "kanka çok iyi ya", "aynen ben de öyle düşünüyorum", "tamam anlaştık", "kahve içelim mi", "kadıköy'de buluşalım",
    "kanka param yok", "ay sonu geldi yine", "bu ne ya", "kim söyledi bunu", "tamam tamam", "of ya",
]
QUESTIONS = [
    "cumartesi geliyor musunuz?", "akşam kim var?", "nerdesiniz?", "kanka saat kaçta buluşuyoruz?",
    "maçı nerede izliyoruz?", "bilet alan oldu mu?", "kim araba getiriyor?", "yemek ne yapıyoruz?",
]
PERSONA = {
    "Burak": [
        "kanka dinleyin şimdi", "bir şey anlatacağım", "ve sonra ne oldu biliyor musunuz", "kanka inanmazsınız",
        "bu çok önemli", "dün gece neler oldu neler", "kanka uzun hikaye", "devamı var", "kanka bir de şu var",
        "neyse sonra anlatırım", "nerdesiniz anlatacaklarım var", "geliyorum beş dakikaya", "tamam geliyorum",
        "aynen dediğim gibi", "kanka nerdesiniz ya",
    ],
    "Zeynep": ["hemen bakıyorum", "tamam hallettim", "ben buradayım", "buldum atıyorum", "evet evet", "aynen geliyorum"],
    "Emre": [
        "GOOOOL", "KANKA NE DİYORSUN", "İNANMIYORUM", "HAKEM NEREYE BAKIYOR", "ŞAMPİYON OLUYORUZ",
        "kanka maç kaçta", "aynen izleriz", "maça geliyorum", "nerdesiniz maç başlıyor", "tamam bende toplanalım",
        "kanka bilet buldum", "aynen bu sene bizim", "geliyorum yoldayım",
    ],
    "Selin": ["bunu görmeniz lazım", "fotoğrafları atıyorum", "kanka şuna bakın", "dün çektim bunu"],
    "Can": [
        "uyuyan var mı", "kanka uyuyamıyorum", "bu saatte kim ayakta", "bir dizi buldum çok iyi", "sabah dersim var ama",
        "gece gece acıktım", "kanka hayat ne garip", "yarın kesin erken yatıyorum", "aynen yine sabahladık",
    ],
    "Elif": [
        "kanka ben gelemiyorum", "bu hafta gelemem", "ben gelemicem ya", "bir dahakine kesin", "tamam siz gidin",
        "aynen sonra görüşürüz", "işim çıktı ya", "annemler geliyor", "bakarız kanka", "haber veririm",
        "ders çalışmam lazım", "yorgunum bugün", "nerdesiniz belki uğrarım", "geliyorum dedim ama emin değilim",
        "kanka söz bu sefer geliyorum", "tamam geliyorum", "çok isterdim ya", "siz nerdesiniz şimdi",
    ],
    "Mert": ["sjsjsjsj", "kdkdkdkdk", "ahahaha", "hahaha kanka", "asdfghjkl", "dkdkdkdk ne diyorsun", "aynen ya", "kanka öldüm"],
    "Deniz": ["olur", "tamam ya", "geç gördüm", "kusura bakmayın şimdi gördüm", "ben de gelirim", "aynen"],
}
WEIGHTS = {"Burak": 23, "Zeynep": 19, "Emre": 15, "Selin": 14, "Can": 9, "Elif": 9, "Mert": 7}
LINES = []


def stamp(when):
    return when.strftime("%d.%m.%Y %H:%M")


def say(when, name, text):
    LINES.append(f"{stamp(when)} - {name}: {text}")


def text_for(name):
    roll = rng.random()
    if name == "Selin" and roll < 0.22:
        return "<Medya dahil edilmedi>"
    if roll < 0.02:
        return "<Medya dahil edilmedi>"
    if roll < 0.025:
        return "Bu mesaj silindi"
    if roll < 0.40:
        return rng.choice(PERSONA[name])
    if roll < 0.47:
        return rng.choice(QUESTIONS)
    if roll < 0.49:
        return rng.choice(COMMON) + "\n" + rng.choice(COMMON)
    if roll < 0.52:
        return "şuna bakın https://www.youtube.com/watch?v=" + str(rng.randrange(100000, 999999))
    if roll < 0.56:
        return rng.choice(COMMON) + rng.choice(["!!", "??", "?!"])
    return rng.choice(COMMON)


def session(start, names, weights, length):
    when = start
    for _ in range(length):
        name = rng.choices(names, weights)[0]
        say(when, name, text_for(name))
        if name == "Burak" and rng.random() < 0.10:
            for _ in range(rng.randrange(1, 6)):
                when += timedelta(seconds=rng.randrange(20, 90))
                say(when, "Burak", rng.choice(PERSONA["Burak"]))
        when += timedelta(seconds=rng.randrange(20, 400))
    return when


def main():
    first = datetime(2026, 1, 3, 19, 40)
    LINES.append(f"{stamp(first)} - Mesajlar ve aramalar uçtan uca şifrelidir. Bu sohbetin dışındaki hiç kimse, WhatsApp bile okuyamaz veya dinleyemez.")
    LINES.append(f"{stamp(first)} - Burak, \"Lise Tayfa\" grubunu oluşturdu")
    LINES.append(f"{stamp(first)} - Burak sizi ekledi")

    day_names = list(WEIGHTS)
    day_weights = list(WEIGHTS.values())
    night_names = ["Can", "Burak", "Mert", "Zeynep"]
    night_weights = [62, 18, 12, 8]
    deniz_quiet = (datetime(2026, 6, 20), datetime(2026, 7, 24))

    day = datetime(2026, 1, 3)
    end = datetime(2026, 11, 20)
    last_end = first
    while day <= end:
        if rng.random() < 0.93:
            for _ in range(rng.choice([1, 1, 1, 2, 2])):
                start = day + timedelta(hours=rng.choice([9, 12, 13, 17, 18, 19, 20, 21, 22]), minutes=rng.randrange(60))
                if start <= last_end:
                    start = last_end + timedelta(minutes=rng.randrange(30, 120))
                last_end = session(start, day_names, day_weights, rng.randrange(4, 15))
                if rng.random() < 0.30 and not deniz_quiet[0] <= day <= deniz_quiet[1]:
                    late = last_end + timedelta(hours=rng.randrange(3, 19), minutes=rng.randrange(60))
                    say(late, "Deniz", rng.choice(PERSONA["Deniz"]))
                    last_end = late
        if rng.random() < 0.42:
            start = day + timedelta(days=1, hours=rng.choice([0, 0, 1, 1, 2, 2, 2, 3]), minutes=rng.randrange(60))
            if start > last_end:
                last_end = session(start, night_names, night_weights, rng.randrange(3, 10))
        day += timedelta(days=1)

    sys.stdout.write("\n".join(LINES) + "\n")


if __name__ == "__main__":
    main()
