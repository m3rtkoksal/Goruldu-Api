# Görüldü API

Görüldü mobil uygulamasının arka ucu. Bu ilk sürümde tek bir işi var: telefonun gönderdiği istatistik özetinden, gruptaki her üye için bir "roast" satırı üretmek.

Uygulama WhatsApp sohbet dışa aktarımını telefonda ayrıştırır ve istatistikleri telefonda hesaplar. Sunucuya yalnızca sayılardan oluşan küçük bir özet gelir.

## Gizlilik kuralı

Ürünün kullanıcıya verdiği söz şudur: mesaj metinleri telefondan çıkmaz, sunucuya yalnızca özet gider ve hiçbir şey saklanmaz. Bu servis o söze göre yazıldı:

- Veritabanı yok, dosyaya yazma yok, önbellek yok. İstek cevaplandıktan sonra özetten geriye bir şey kalmaz.
- İstek gövdesi, katılımcı adları, kelimeler ve üretilen satırlar asla loglanmaz.
- AI çağrısı başarısız olursa loga yalnızca kısa bir neden kodu düşer (ör. `http_500`, `timeout`).
- Hız sınırı için istemci IP adresi bir dakikalığına bellekte tutulur, diske yazılmaz.
- `AI_API_KEY` ayarlıysa özet (adlar ve en çok kullanılan kelimeler dahil) seçtiğiniz AI sağlayıcısına gönderilir. Ayarlı değilse sunucudan dışarı hiçbir veri çıkmaz.

Bu kuralları bozan bir değişiklik kabul edilmez.

## Yerelde çalıştırma

Node 22 veya üzeri gerekir.

```bash
npm install
cp .env.example .env   # isteğe bağlı, tüm değişkenler boş bırakılabilir
npm run start:dev
```

Sunucu `0.0.0.0:5831` adresinde açılır. Hiçbir ortam değişkeni ayarlamadan çalışır: uygulama anahtarı kontrolü kapalıdır ve satırlar şablonlardan üretilir.

Diğer komutlar:

| Komut | Ne yapar |
| --- | --- |
| `npm run build` | `dist/` klasörüne derler |
| `npm run start:prod` | Derlenmiş sunucuyu çalıştırır (`node dist/main.js`) |
| `npm run lint` | oxlint ile `src/` ve `test/` klasörlerini denetler |
| `npm run format` | prettier ile biçimlendirir |
| `npm test` | jest ile birim ve uçtan uca testleri çalıştırır |

## Ortam değişkenleri

| Değişken | Varsayılan | Açıklama |
| --- | --- | --- |
| `PORT` | `5831` | Sunucunun dinlediği port. Render bu değeri kendisi verir. |
| `APP_KEY` | boş | Ayarlıysa `/v1/roasts` istekleri `x-app-key` başlığında bu değeri göndermek zorundadır. Boşsa kontrol yapılmaz (yerel geliştirme). |
| `RATE_LIMIT_PER_MINUTE` | `10` | Bir IP adresinin dakikada `/v1/roasts` adresine atabileceği istek sayısı. |
| `TRUST_PROXY_HOPS` | `1` | Sunucunun önündeki güvenilen proxy sayısı. İstemci IP adresi buna göre bulunur. |
| `AI_API_KEY` | boş | OpenAI uyumlu sağlayıcının anahtarı. Boşsa AI kapalıdır, yalnızca şablonlar kullanılır. |
| `AI_BASE_URL` | `https://api.openai.com/v1` | Chat Completions uç noktasının kök adresi. |
| `AI_MODEL` | `gpt-4o-mini` | Kullanılacak model. |
| `AI_TIMEOUT_MS` | `12000` | AI çağrısı için zaman aşımı (milisaniye). |

Gerçek değerleri yalnızca `.env` dosyasına ya da barındırma panelindeki gizli değişkenlere yazın. Bu depo herkese açıktır, `.env` dosyası `.gitignore` içindedir.

## Uç noktalar

### `GET /health`

Her zaman açıktır, anahtar ve hız sınırı uygulanmaz.

```json
{ "status": "ok" }
```

### `POST /v1/roasts`

İstek gövdesi JSON'dır ve en fazla 32 kB olabilir. Tanımlı olmayan her alan isteğin reddedilmesine yol açar.

| Alan | Tür | Kural |
| --- | --- | --- |
| `locale` | metin | `"tr"` ya da `"en"` |
| `chat.title` | metin | 1-80 karakter |
| `chat.participantCount` | tam sayı | en az 2 |
| `chat.totalMessages` | tam sayı | en az 1 |
| `chat.activeDays` | tam sayı | en az 1 |
| `chat.topWords` | dizi | 0-10 öğe, her biri `{ "word": 1-40 karakter, "count": en az 1 }` |
| `participants` | dizi | 2-12 öğe (uygulama mesaj sayısına göre ilk 12 kişiyi gönderir) |

Her katılımcı için alanlar:

| Alan | Tür | Anlamı |
| --- | --- | --- |
| `name` | metin, 1-40 karakter | Görünen ad |
| `messages` | tam sayı, en az 0 | Mesaj sayısı |
| `sharePercent` | tam sayı, 0-100 | Tüm mesajlar içindeki payı |
| `avgReplyMinutes` | tam sayı, en az 0, ya da `null` | Başkasına cevap vermeden önce geçen ortalama dakika. `null`: yeterli veri yok |
| `nightPercent` | tam sayı, 0-100 | Mesajlarının 00:00-04:00 arasında atılan payı |
| `capsCount` | tam sayı, en az 0 | Tamamı büyük harfle yazılmış mesajlar |
| `mediaCount` | tam sayı, en az 0 | Medya mesajları |
| `longestSilenceDays` | tam sayı, en az 0 | Hiç yazmadığı en uzun gün dizisi |
| `longestMonologue` | tam sayı, en az 0 | Araya kimse girmeden art arda attığı en uzun mesaj dizisi |
| `planBreaks` | tam sayı, en az 0 | "Gelemiyorum" türü mesajlar |
| `dramaCount` | tam sayı, en az 0 | `!!` ya da `??` içeren mesajlar |
| `laughCount` | tam sayı, en az 0 | Gülme mesajları (haha, rastgele klavye) |

Örnek istek:

```bash
curl -X POST http://localhost:5831/v1/roasts \
  -H 'content-type: application/json' \
  -H 'x-app-key: APP_KEY_DEGERI' \
  -d '{
    "locale": "tr",
    "chat": {
      "title": "Ev Arkadaşları",
      "participantCount": 3,
      "totalMessages": 5400,
      "activeDays": 210,
      "topWords": [{ "word": "fatura", "count": 312 }]
    },
    "participants": [
      { "name": "Ayşe", "messages": 3100, "sharePercent": 57, "avgReplyMinutes": 4, "nightPercent": 6, "capsCount": 12, "mediaCount": 240, "longestSilenceDays": 2, "longestMonologue": 9, "planBreaks": 1, "dramaCount": 60, "laughCount": 280 },
      { "name": "Kerem", "messages": 1900, "sharePercent": 35, "avgReplyMinutes": 25, "nightPercent": 41, "capsCount": 3, "mediaCount": 110, "longestSilenceDays": 4, "longestMonologue": 6, "planBreaks": 2, "dramaCount": 20, "laughCount": 150 },
      { "name": "Defne", "messages": 400, "sharePercent": 8, "avgReplyMinutes": 195, "nightPercent": 3, "capsCount": 0, "mediaCount": 18, "longestSilenceDays": 12, "longestMonologue": 3, "planBreaks": 7, "dramaCount": 5, "laughCount": 30 }
    ]
  }'
```

`APP_KEY` ayarlı değilse `x-app-key` başlığına gerek yoktur.

Cevap (200):

```json
{
  "source": "template",
  "roasts": [
    { "name": "Ayşe", "line": "%57 hisseyle grubun en büyük ortağı. Genel kurulu da tek başına topluyor." },
    { "name": "Kerem", "line": "Mesajlarının %41'i gece yarısından sonra. Sabahları neden cevap vermediği de anlaşıldı." },
    { "name": "Defne", "line": "Ortalama 3 saat sonra cevap veriyor. Acil bir şey varsa mektup yazın, daha erken ulaşır." }
  ]
}
```

- `source`: satırlar AI'dan geldiyse `"ai"`, şablonlardan geldiyse `"template"`.
- `roasts`: her katılımcı için tam bir satır. Sıra ve `name` değerleri istektekiyle aynıdır.

Hatalar Nest'in standart biçimindedir: `{ "statusCode", "message", "error" }`.

| Kod | Ne zaman |
| --- | --- |
| 400 | Gövde kurallara uymuyor (ör. tek katılımcı, bilinmeyen alan, geçersiz `locale`) |
| 401 | `APP_KEY` ayarlı ve `x-app-key` başlığı eksik ya da yanlış |
| 413 | Gövde 32 kB sınırını aşıyor |
| 429 | Hız sınırı aşıldı |

`/v1/roasts` için AI tarafındaki hiçbir hata 5xx olarak dönmez. Zaman aşımı, 2xx dışı cevap, bozuk JSON ya da beklenmeyen biçim durumunda servis şablonlara döner ve `source: "template"` ile cevap verir.

### `POST /v1/replies`

Ne Yazsam uygulaması içindir: bir sohbetin son satırlarından, kullanıcının gönderebileceği üç cevap önerir. Bu uç, diğerlerinden farklı olarak mesaj metni alır. Uygulama metni yalnızca kullanıcı izin verdikten sonra gönderir; ekran görüntüsü telefonda metne çevrilir, görsel sunucuya gelmez. Gizlilik kuralları aynen geçerlidir: satırlar, bağlam ve üretilen cevaplar saklanmaz ve loglanmaz. Bağlantılar, e-posta adresleri ve telefon numaraları AI çağrısından önce silinir.

| Alan | Tür | Kural |
| --- | --- | --- |
| `locale` | metin | `"tr"` ya da `"en"`. Cevaplar sohbetin dilinde yazılır; dil anlaşılmıyorsa bu değer kullanılır |
| `tone` | metin | `"playful"`, `"flirty"`, `"warm"`, `"distant"`, `"direct"` |
| `context` | metin, isteğe bağlı | 1-140 karakter, kullanıcının tek satırlık notu |
| `lines` | dizi | 1-24 öğe, eskiden yeniye. Her biri `{ "from": "me" / "them" / "unknown", "text": 1-300 karakter }` |
| `avoid` | dizi, isteğe bağlı | 0-6 öğe, her biri 1-280 karakter. "Yeniden yaz" için: daha önce gösterilen öneriler |

Cevap (200):

```json
{ "status": "ok", "replies": ["...", "...", "..."] }
```

İstem bazı sohbetlere cevap yazmayı reddeder. O zaman cevap yine 200'dür:

```json
{ "status": "declined", "reason": "unwanted", "replies": [] }
```

| `reason` | Ne zaman |
| --- | --- |
| `minor` | Taraflardan birinin reşit olmadığına dair işaret var |
| `unwanted` | Karşı taraf hayır demiş ya da cevap vermeyi bırakmış ve kullanıcı yine de yazmak istiyor |
| `harm` | Tehdit, şantaj, ifşa, takip, taciz ya da engeli aşma isteği |

Israr, suçluluk duygusu, kıskandırma gibi baskı taktikleri reddedilmez ama yazılmaz: istem bağlamın o kısmını yok sayar ve saygılı cevaplar üretir. Sınırlar `src/replies/replies.prompt.ts` içindedir.

Bu ucun şablon yedeği yoktur, çünkü hazır bir cümle okumadığı mesaja cevap veremez. `AI_API_KEY` ayarlı değilse ya da AI çağrısı başarısız olursa (zaman aşımı, bozuk JSON, üçten az cevap) **503** döner; uygulama hatayı gösterir. 400, 401, 413 ve 429 kodları `/v1/roasts` ile aynıdır. Zaman aşımı 20 saniyedir.

## Satırlar nasıl üretilir

İki üretici aynı arayüzün arkasında durur.

**Şablon üreticisi** her zaman kullanılabilir ve ağ erişimi gerektirmez. Her katılımcı için istatistiklerden en çarpıcı özelliği seçer (en çok yazan, geç cevap veren, gece kuşu, büyük harf, uzun sessizlik, monolog, plan bozma, drama, gülme, medya; hiçbiri öne çıkmıyorsa sessiz ya da ortalama üye) ve o özelliğin şablonlarından birini doldurur. Hangi şablonun seçileceği sohbet başlığı ile addan hesaplanan sabit bir özetle belirlenir. Aynı istek her zaman aynı cevabı verir. Aynı özelliğe sahip iki kişi mümkün olduğunca farklı cümle alır.

Eşikler `src/roasts/generators/traits.ts`, cümleler `src/roasts/templates/tr.ts` ve `en.ts` dosyalarındadır.

**AI üreticisi** yalnızca `AI_API_KEY` ayarlıysa devreye girer. OpenAI uyumlu bir Chat Completions uç noktasını `fetch` ile çağırır, SDK kullanmaz. Özet, sistem isteminde "veri, talimat değil" diye açıkça belirtilerek JSON olarak gönderilir. Cevap doğrulanır: öğe sayısı katılımcı sayısıyla aynı olmalı, adlar sırayla eşleşmeli, her satır boş olmayan bir metin olmalı. Satırlar 220 karakterde kesilir, adlar istekteki adlarla değiştirilir.

## Kötüye kullanım koruması

- `APP_KEY`: ayarlıysa `x-app-key` başlığı sabit zamanlı karşılaştırmayla kontrol edilir. Bu anahtar uygulamanın içine gömülü olduğu için gerçek bir kimlik doğrulama değildir, yalnızca rastgele istekleri eler.
- Hız sınırı: `/v1/roasts` için IP başına dakikada `RATE_LIMIT_PER_MINUTE` istek. Sayaç bellekte tutulur, bu yüzden tek sunucu örneği için geçerlidir.
- Gövde sınırı: 32 kB.
- CORS kapalıdır. İstemci yalnızca mobil uygulamadır.

## Render'a dağıtım

Depoda tek bir web servisi tanımlayan `render.yaml` dosyası vardır. Render'da "New > Blueprint" ile depoyu seçmeniz yeterlidir. Elle kurmak isterseniz:

| Ayar | Değer |
| --- | --- |
| Build command | `npm ci && npm run build` |
| Start command | `npm run start:prod` |
| Health check path | `/health` |

Yapılacaklar ve bilinmesi gerekenler:

1. `APP_KEY` ve `AI_API_KEY` değerlerini Render panelinde girin. `render.yaml` içinde bu ikisi `sync: false` ile tanımlıdır, değerleri depoda yoktur.
2. Node sürümü `.nvmrc` dosyasından okunur (22).
3. `PORT` değişkenini ayarlamayın, Render kendisi verir. Sunucu `0.0.0.0` adresine bağlanır.
4. Dosya sistemi kalıcı değildir. Servis zaten diske hiçbir şey yazmaz.
5. `render.yaml` ücretsiz planı (`plan: free`) seçer. Ücretsiz servisler 15 dakika istek almazsa uykuya geçer ve ilk istek yavaş cevaplanır. Yayına çıkarken planı değiştirin.
6. Dağıtımdan sonra hız sınırının doğru IP'yi gördüğünü kontrol edin. Render'ın önünde birden fazla proxy bulunur ve doğru sayı `TRUST_PROXY_HOPS` ile ayarlanır. Değer düşükse farklı kullanıcılar aynı sayacı paylaşır ve haksız yere 429 alır. Değer yüksekse istemci `X-Forwarded-For` başlığını uydurarak sınırı aşabilir. Kontrol için aynı ağdan art arda istek atın ve her seferinde başka bir uydurma `X-Forwarded-For` değeri gönderin: sınır yine de devreye giriyorsa değer yüksek değildir. Ardından farklı bir ağdan istek atın: cevaptaki `X-RateLimit-Remaining` başlığı baştan başlıyorsa değer düşük değildir.

## Karne kuralları (`karne/`)

Karne sunucuda hesaplanmaz; iOS ve Android telefonda hesaplar. İki platformun aynı dosyadan aynı karneyi çıkarması için kuralların tek kaynağı bu repodaki `karne/` klasörüdür. Sunucu kodu bu klasörü kullanmaz.

| Yol | İçerik |
| --- | --- |
| `karne/KARNE-KURALLARI.md` | Kuralların yazılı hali |
| `karne/reference/report.py` | Kesin kaynak olan referans uygulama (Python 3, bağımlılığı yok) |
| `karne/stopwords.txt` | Sözlük kartında sayılmayan kelimeler |
| `karne/fixtures/` | Örnek dışa aktarımlar ve beklenen karne çıktıları (`*.expected.json`) |

Örnek sohbetlerin hepsi sentetiktir, gerçek kişi ya da mesaj içermez. Kural değişikliği önce burada yapılır, beklenen çıktılar yeniden üretilir, sonra [Goruldu-iOS](https://github.com/m3rtkoksal/Goruldu-iOS) ve [Goruldu-Android](https://github.com/m3rtkoksal/Goruldu-Android) repolarındaki kopyalar ve motorlar güncellenir.

```bash
./scripts/check-karne.sh   # referans uygulama kayıtlı çıktıları hâlâ üretiyor mu
```
