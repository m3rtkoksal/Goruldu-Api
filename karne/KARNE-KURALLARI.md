# Karne kuralları

Görüldü, WhatsApp dışa aktarımını telefonda okur ve bir karne çıkarır. Bu belge karnenin nasıl hesaplandığını anlatır. iOS (Swift) ve Android (Kotlin) aynı kuralları uygular ve aynı dosyadan aynı karneyi üretir.

Kesin kaynak `reference/report.py` dosyasıdır. Bu belgeyle kod çelişirse kod geçerlidir. `fixtures/` altındaki her `.txt` için `.expected.json` bu koddan üretilir. İki platformun testleri bu dosyalarla birebir eşleşmek zorundadır.

Kural değiştirirken sıra: önce `report.py`, sonra `fixtures/*.expected.json` yeniden üretilir, sonra iOS ve Android aynı sürümde güncellenir.

```bash
cd fixtures
for f in *.txt; do python3 ../reference/report.py "$f" > "${f%.txt}.expected.json"; done
```

## Girdi

- `.txt` dosyası ya da içinde `.txt` olan `.zip`. Zip içinde `_chat.txt` varsa o, yoksa ilk `.txt` okunur.
- UTF-8. Baştaki BOM atılır. `\r\n` ve `\r` satır sonları `\n` yapılır. U+202F ve U+00A0 boşluğa çevrilir.
- Yön işaretleri (U+200E, U+200F, U+202A–U+202E, U+2066–U+2069, U+FEFF) metinden silinir.

### Sohbet adı

Dosya adından çıkar (`.txt` / `.zip` uzantısı atıldıktan sonra, büyük küçük harf ayrımı yok):

| Dosya adı | Sohbet adı |
| --- | --- |
| `WhatsApp Chat with X` | `X` |
| `WhatsApp Chat - X` | `X` |
| `WhatsApp Sohbeti - X` | `X` |
| `X ile WhatsApp Sohbeti` | `X` |
| `_chat` | boş |
| başka | dosya adı |

Zip içindeki dosya `_chat.txt` ise zip'in adı kullanılır. Ad boş çıkarsa uygulama "Sohbet" / "Chat" yazar.

## Satırlar

Bir mesaj başlık satırıyla başlar. Başlığa uymayan satır, önceki mesajın devamıdır.

- iOS: `[26.11.2026 22:14:05] Burak: mesaj`
- Android: `26.11.2026 22:14 - Burak: mesaj`

Tarih `gün ay yıl` ya da `ay gün yıl` olabilir; ayraç `.`, `/` ya da `-`. Yıl iki haneliyse 2000 eklenir. Saatten sonra `AM`/`PM` (ya da `ÖÖ`/`ÖS`) gelebilir, saniye olmayabilir. Düzenli ifadeler `report.py` içindeki `IOS_HEADER` ve `ANDROID_HEADER` ile aynıdır.

Gün mü ay mı önce:

1. Herhangi bir başlıkta ilk sayı 12'den büyükse gün önce.
2. Değilse ikinci sayı 12'den büyükse ay önce.
3. İkisi de değilse, iki okumada da tarihlerin kaç kez geriye gittiği sayılır. Az olan seçilir, eşitse gün önce.

Başlıktan sonraki kısım ilk `": "` ile gönderen ve metin diye ayrılır. `": "` yoksa satır sistem satırıdır ve atlanır. Gönderen adı boşsa ya da 50 karakterden uzunsa satır atlanır. Geçersiz tarih (ör. 31 Şubat) içeren satır atlanır.

### Mesaj türü

Metin kırpılır, sonundaki `<Bu mesaj düzenlendi>` / `<This message was edited>` atılır, küçük harfe çevrilip sondaki nokta silinerek bakılır:

- **Medya:** `<Medya dahil edilmedi>`, `<Media omitted>`, `null`, `görüntü/video/ses/çıkartma/gif/belge/kişi kartı dahil edilmedi`, `image/video/audio/sticker/gif/document/contact card omitted`, `<ekli: …>` / `<attached: …>` ile başlayan, `(dosya ekli)` / `(file attached)` ile biten.
- **Silinmiş:** `Bu mesaj silindi`, `Bu mesajı sildiniz`, `This message was deleted`, `You deleted this message`.
- **Sistem (atlanır):** metni U+200E ile başlayan ve yukarıdakilere uymayan satır; `uçtan uca şifreli` ya da `end-to-end encrypted` geçen satır.
- **Metin:** geri kalan her şey.

Medya ve silinmiş mesajlar sayılara ve zamanlamaya girer, kelime ve içerik sayımlarına girmez.

Mesaj kalmazsa hata `unrecognized`. Mesaj sayısı 20'den azsa ya da tek gönderen varsa hata `tooShort`.

## Küçük harf ve kelime

- Sohbet Türkçe sayılır: metin mesajlarındaki `ı ğ ş İ Ğ Ş` sayısı en az 3 ve metin mesajı sayısının en az 1/50'si ise.
- Küçük harf: `İ → i`, `’ → '`, Türkçe sohbette `I → ı`, sonra dilden bağımsız küçültme.
- Harf sayılan kod noktaları (küçültmeden sonra): `a–z`, U+00DF–U+00F6, U+00F8–U+00FF, U+0100–U+017F. Gerisi ayraçtır.
- Metin boşluk, satır sonu ve tab ile parçalara bölünür. `http://`, `https://`, `www.` ile başlayan parça atlanır. Kalan parçalar harf olmayan her yerden kelimelere ayrılır.

## Kişi başı sayılar

| Alan | Kural |
| --- | --- |
| `messages` | Kişinin tüm mesajları |
| `sharePercent` | `messages × 100 / toplam`, yarım yukarı yuvarlanır |
| `replyCount`, `avgReplyMinutes`, `slowReplies` | Bir önceki mesaj başkasınınsa ve aradaki süre 0–72 saat ise cevap sayılır. Ortalama dakikaya yuvarlanır; 3'ten az cevap varsa `null`. 6 saat ve üstü gecikme `slowReplies` |
| `nightPercent` | 00:00–03:59 arası mesajların payı |
| `capsCount` | En az 5 büyük harf olan ve hiç küçük harf olmayan metin mesajı |
| `mediaCount` | Medya mesajı |
| `longestSilenceDays` | Kişinin yazdığı iki gün arasındaki en uzun boşluk (gün) ya da son yazdığı günden sohbetin son gününe kadar geçen gün; büyük olan |
| `longestMonologue` | Araya kimse girmeden art arda attığı en çok mesaj |
| `planBreaks` | `gelemiyorum`, `gelemem`, `gelemicem`, `gelemiycem`, `gelemeyeceğim`, `gelemiyoruz`, `gelemeyiz`, `iptal`, `can't come`, `cant come`, `can't make it`, `cant make it` geçen metin mesajı |
| `dramaCount` | `!!`, `??`, `?!`, `!?` geçen metin mesajı |
| `laughCount` | 😂 ya da 🤣 geçen; `haha`, `hehe`, `ahah`, `jaja` geçen; ya da rastgele klavye kelimesi olan metin mesajı. Rastgele klavye: hiç sesli harf yok ve en az 6 harf, ya da en az 8 harf ve sesli sayısı × 4 < uzunluk. Sesliler `a e i o u y ı ö ü` |

Kişiler mesaj sayısına göre çoktan aza sıralanır. Eşitlikte sohbette önce yazan önce gelir. Aşağıdaki bütün "kazanan" seçimlerinde eşitlik bu sıradaki ilk kişi lehine bozulur.

## Kartlar

- **Çenesi Düşük (`talker`):** listenin ilk kişisi.
- **Görüldü Kralı (`slowReplier`):** `replyCount ≥ 10` olanlar arasında en yüksek `avgReplyMinutes`. Bu havuzda ikiden az kişi varsa `replyCount ≥ 3` olanlara bakılır; o da boşsa kart yoktur. `fastest…` alanları aynı havuzdaki en düşük ortalamadır, havuzda tek kişi varsa `null`. WhatsApp dışa aktarımında okundu bilgisi yoktur; bu kart cevap süresinden hesaplanır.
- **Gece Kuşu (`nightOwl`):** en az 20 mesajı olanlar (kimse yoksa herkes) arasında gece payı en yüksek kişi. Hiç gece mesajı yoksa kart yoktur. `hours` kazananın 24 saatlik dağılımı, `peakHour` en dolu saat (eşitlikte küçük olan).
- **Sözlük (`topWords`):** en az 3 harfli, `stopwords.txt` içinde olmayan, en az 2 kez geçen kelimelerden ilk 5. Sıra: sayı çoktan aza, sonra kod noktasına göre alfabetik.
- **Ödüller (`awards`):** sırayla aşağıdaki tablo. Değeri en yüksek kişi kazanır; değer eşiğin altındaysa ödül verilmez.

| `id` | Alan | Eşik | Ücretli |
| --- | --- | --- | --- |
| `planBreaker` | `planBreaks` | 2 | hayır |
| `ghost` | `longestSilenceDays` | 7 | hayır |
| `capsLock` | `capsCount` | 3 | hayır |
| `monologue` | `longestMonologue` | 5 | evet |
| `drama` | `dramaCount` | 3 | evet |
| `mediaSpammer` | `mediaCount` | 5 | evet |
| `laugher` | `laughCount` | 3 | evet |

## Çıktı

Alan adları ve sıra `fixtures/*.expected.json` ile aynıdır. Hata durumunda çıktı `{"error": "unrecognized"}` ya da `{"error": "tooShort"}` olur.

## Örnek dosyalar

| Dosya | Neyi dener |
| --- | --- |
| `lise-tayfa.txt` | Android, Türkçe, 8 kişi, 4.864 mesaj. Uygulamadaki "örnek karne" de budur. `reference/make_sample.py` üretir |
| `ios-tr.txt` | iOS, Türkçe, BOM, `\r\n`, yön işaretleri, çok satırlı mesaj, telefon numarası gönderen, düzenlenmiş ve silinmiş mesaj, `I → ı` |
| `android-en-us.txt` | Android, `ay/gün/yıl`, 12 saatlik `AM`/`PM`, U+202F, belirsiz tarih sırası |
| `ios-en-gb.txt` | iOS, `gün/ay/yıl`, belirsiz tarih sırası, `<attached: …>` |
| `not-a-chat.txt` | `unrecognized` |
| `too-short.txt` | `tooShort` |
