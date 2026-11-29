# AGENTS.md

Görüldü API: telefonun gönderdiği sohbet istatistiği özetinden üye başına bir "roast" satırı üreten NestJS 12 servisi. Sözleşme ve ortam değişkenleri için `README.md` dosyasına bakın.

## Gizlilik kuralları (pazarlık konusu değil)

- Kalıcılık yok: veritabanı, dosyaya yazma, önbellek ya da kuyruk eklemeyin.
- İstek gövdesini, katılımcı adlarını, kelimeleri, sohbet satırlarını ve üretilen satırları ya da cevapları loglamayın. Hata mesajlarını da loglamayın, içlerinde gövdeden parça olabilir.
- Loga yalnızca kısa neden kodları düşer (ör. `http_500`, `timeout`, hata sınıfının adı).
- Telemetri ya da izleme aracı eklemeyin (ör. `@nestjs/observe`): istek verisini dışarı taşır.

## Mimari

```
src/main.ts                 Sunucuyu başlatır: 0.0.0.0, PORT (varsayılan 5831)
src/app.setup.ts            HTTP ayarları: trust proxy, helmet, 32 kB gövde sınırı, ValidationPipe
src/app.module.ts           ConfigModule, ThrottlerModule, HealthModule, RoastsModule
src/config/env.ts           Ortam değişkeni okuma yardımcıları
src/common/                 AppKeyGuard (x-app-key), RateLimitGuard (429)
src/health/                 GET /health
src/roasts/
  roasts.controller.ts      POST /v1/roasts; guard sırası: hız sınırı, sonra anahtar
  roasts.service.ts         AI açıksa AI'ı dener, her hatada şablona döner
  dto/                      İstek doğrulaması (class-validator) ve cevap tipleri
  generators/
    roast-generator.ts      Ortak arayüz
    traits.ts               Katılımcı başına en çarpıcı özelliği seçen kurallar ve eşikler
    template.generator.ts   Belirlenimci şablon üreticisi
    ai.generator.ts         OpenAI uyumlu Chat Completions çağrısı (fetch) ve cevap doğrulaması
    ai.prompt.ts            Sistem istemi ve kullanıcı mesajı
  templates/                tr.ts, en.ts (cümleler), format.ts (sayı, süre, yüzde eki)
src/replies/                POST /v1/replies (Ne Yazsam): sohbet satırlarından üç cevap; şablon yedeği yok, AI hatasında 503
test/                       Uçtan uca testler (supertest), örnek veri, jest hazırlık dosyası
```

Katmanlar: controller yalnızca HTTP ile ilgilenir, service üretici seçer, üreticiler saf mantıktır. Şablon üreticisi ağa çıkmaz ve aynı girdiye her zaman aynı çıktıyı verir.

`app.setup.ts` hem gerçek sunucuda hem testlerde kullanılır. HTTP davranışını değiştiren her şeyi oraya koyun.

`karne/` klasörü sunucunun parçası değildir: telefonda hesaplanan karnenin kurallarını, referans uygulamasını ve örnek dosyalarını tutar (bkz. `karne/KARNE-KURALLARI.md`). `karne/fixtures/*.expected.json` dosyalarını elle düzenlemeyin; `karne/reference/report.py` ile yeniden üretin ve iOS ile Android repolarındaki kopyaları aynı değişiklikte güncelleyin.

## Komutlar

```bash
npm run lint     # oxlint, hatasız geçmeli
npm run build    # nest build
npm test         # jest: birim + uçtan uca
npm run format   # prettier
./scripts/check-karne.sh   # karne/ değiştiyse: referans çıktılar tutuyor mu
```

Bir değişikliği bitirmeden önce üçünü de (lint, build, test) çalıştırın.

## Kurallar

- Proje ESM'dir: göreli importlar `.js` ile biter. Testlerde `jest` nesnesi `@jest/globals` içinden import edilir.
- Şablon eklerken ya da değiştirirken: özellik başına dil başına en az 3 varyant, en fazla yaklaşık 140 karakter, emoji yok, ada ek getirmeyin (ad cümlede geçmez). Türkçe sayılar `formatNumberTr`, yüzde ekleri `formatPercentPossessiveTr` ile yazılır.
- Ton: arkadaşlar arası sevecen takılma. Dış görünüş, beden, etnik köken, din, cinsiyet, cinsel yönelim, sağlık ve engellilik üzerine şaka yok. Küfür yok.
- AI hatası `/v1/roasts` ve `/v1/reading` için asla 5xx döndürmez, şablona düşer. `/v1/replies` tek istisnadır: şablonu yoktur, 503 döner.
- `/v1/replies` güvenlik sınırları (ısrar ve baskı yok, reşit olmayan, hayır demiş kişi, tehdit ve ifşa) `src/replies/replies.prompt.ts` içindedir. Sınırı gevşeten bir değişiklik kabul edilmez; `test/replies.e2e-spec.ts` bu satırların istemde durduğunu sınar.
- `test/support/nest-esm-for-cjs.ts` dosyasını silmeyin: `@nestjs/throttler` CommonJS olarak yayımlanıyor ve jest, Node 24.9 öncesinde ESM olan Nest paketlerini `require` ile yükleyemiyor.

## Yasaklar

- Gizli değer commit etmek (depo herkese açık). Gerçek değerler yalnızca `.env` içinde ya da barındırma panelinde durur.
- `console.log` (Nest `Logger` kullanın).
- `any`.
- Kodu anlatan yorumlar. Yorum yalnızca koddan anlaşılmayan nedeni açıklar.
- Bu sürümün kapsamı dışındaki özellikler: kullanıcı hesabı, veritabanı, satın alma.
