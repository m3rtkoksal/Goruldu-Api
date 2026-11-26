import {
  formatDurationTr as duration,
  formatNumberTr as num,
  formatPercentPossessiveTr as percentOf,
} from './format.js';
import type { TemplateSet } from './types.js';

export const TR_TEMPLATES: TemplateSet = {
  topTalker: [
    (v) =>
      `Bu grubu podcast sanıyor. ${num(v.messages)} bölüm yayınlamış, abone olan yok.`,
    (v) =>
      `%${v.sharePercent} hisseyle grubun en büyük ortağı. Genel kurulu da tek başına topluyor.`,
    (v) =>
      `Grup sussa da o yazar. ${num(v.messages)} mesajla bu sohbetin hem sunucusu hem konuğu.`,
    (v) =>
      `Aklına gelen her şeyi yazıyor, gelmeyeni de. Kanıtı: ${num(v.messages)} mesaj.`,
  ],
  slowReplier: [
    (v) =>
      `Ona soru sormak, şişeye mesaj koyup denize atmak gibi. Ortalama ${duration(v.replyMinutes)} sonra kıyıya vuruyor.`,
    (v) =>
      `Mesajlara ortalama ${duration(v.replyMinutes)} sonra dönüyor. Kargo bile daha hızlı, üstelik takip numarası var.`,
    (v) =>
      `Onun için “görüldü” başlı başına bir cevap. Yazılısı ortalama ${duration(v.replyMinutes)} sonra geliyor.`,
    (v) =>
      `Ortalama ${duration(v.replyMinutes)} sonra cevap veriyor. Acil bir şey varsa mektup yazın, daha erken ulaşır.`,
  ],
  planBreaker: [
    (v) =>
      `${num(v.planBreaks)} planı bozdu. Takvimi yok, sadece mazereti var.`,
    (v) =>
      `${num(v.planBreaks)} kez “gelemiyorum” yazdı. Onu plana dahil etmek, hava durumuna güvenmek gibi.`,
    (v) =>
      `“Bu sefer kesin geliyorum” sözü ${num(v.planBreaks)} kez boşa çıktı.`,
    (v) =>
      `${num(v.planBreaks)} kez son anda işi çıktı. O işin ne olduğunu hâlâ kimse bilmiyor.`,
  ],
  ghost: [
    (v) =>
      `${num(v.silenceDays)} gün tek kelime yazmadı. Grup tam kayıp ilanı verecekti ki geri döndü.`,
    (v) =>
      `${num(v.silenceDays)} gün ortadan kayboldu, sonra hiçbir şey olmamış gibi “ne kaçırdım” diye geri geldi.`,
    (v) =>
      `En uzun sessizliği ${num(v.silenceDays)} gün. Kış uykusundaki ayılar bile arada bir kıpırdıyor.`,
    (v) =>
      `${num(v.silenceDays)} gün boyunca ses vermedi. Tatilde miydi, bize mi küstü, hâlâ açıklama bekleniyor.`,
  ],
  nightOwl: [
    () =>
      'Gece ikide yazıyor, çünkü o saatte itiraz edecek kimse uyanık değil.',
    (v) =>
      `Mesajlarının ${percentOf(v.nightPercent)} gece yarısından sonra. Sabahları neden cevap vermediği de anlaşıldı.`,
    (v) =>
      `Grubun gece bekçisi. Mesajlarının ${percentOf(v.nightPercent)} herkes uyurken yazılmış, nöbet parası istemesi an meselesi.`,
    (v) =>
      `Baykuşlar bile ona “yat artık” diyor. Mesajlarının ${percentOf(v.nightPercent)} gece yarısı ile sabah dört arasında.`,
  ],
  capsLock: [
    (v) =>
      `${num(v.capsCount)} mesajı baştan sona büyük harfle yazmış. Sakin olduğunu söylüyor, klavyesi aynı fikirde değil.`,
    (v) =>
      `Caps Lock ${num(v.capsCount)} mesaj boyunca açık kalmış. Bağırmıyormuş, sadece vurguluyormuş.`,
    (v) =>
      `${num(v.capsCount)} mesaj tamamen büyük harf. Sesli mesaj atmasına gerek yok, yazısı zaten bağırıyor.`,
    (v) =>
      `Küçük harflere güveni yok. ${num(v.capsCount)} mesajını ekranın öbür tarafından duyduk.`,
  ],
  monologue: [
    (v) =>
      `Art arda ${num(v.monologue)} mesaj atmış, araya giren olmamış. Buna sohbet denmez, konferans denir.`,
    (v) =>
      `Kimse cevap yazmadan üst üste ${num(v.monologue)} mesaj. Kendi kendine konuşmanın yazılısı da varmış.`,
    (v) =>
      `${num(v.monologue)} mesajı art arda sıraladı. Bir cümleyi tek mesaja sığdırmak ona göre değil.`,
    (v) =>
      `Üst üste ${num(v.monologue)} mesaj. Bildirim sesinden bıkan telefonlar kendini sessize aldı.`,
  ],
  drama: [
    (v) =>
      `${num(v.dramaCount)} mesajında “!!” ya da “??” var. Onun dünyasında sıradan haber diye bir şey yok.`,
    (v) =>
      `${num(v.dramaCount)} mesajda ünlemleri ve soru işaretlerini üst üste dizdi. Noktalama işaretleri sendika kurmak üzere.`,
    (v) =>
      `Her şey onun için son dakika haberi. ${num(v.dramaCount)} mesajlık “!!” ve “??” arşivi bunun kanıtı.`,
    (v) =>
      `Tek ünlem ona yetmiyor. ${num(v.dramaCount)} mesajda en az iki tane kullandı, garanti olsun diye.`,
  ],
  laugher: [
    (v) =>
      `${num(v.laughCount)} mesajı gülmekten ibaret. Ya grup çok komik ya da klavyesinin üstünde kedi geziyor.`,
    (v) =>
      `Grubun en sadık seyircisi. En kötü espriye bile güldü, sayaç ${num(v.laughCount)} gösteriyor.`,
    (v) =>
      `${num(v.laughCount)} kez “hahaha” yazdı. O sırada yüzünde tek kasın bile oynamadığından şüpheleniyoruz.`,
    (v) =>
      `Espri yapmıyor, espriye gülüyor. ${num(v.laughCount)} gülme mesajıyla grubun kahkaha efekti.`,
  ],
  media: [
    (v) =>
      `${num(v.mediaCount)} fotoğraf, video ve çıkartma yollamış. Telefonunuzun hafızası neden doldu, artık biliyorsunuz.`,
    (v) =>
      `Yazmaya üşeniyor, göndermeye üşenmiyor. ${num(v.mediaCount)} medya mesajıyla grubun arşiv sorumlusu.`,
    (v) =>
      `${num(v.mediaCount)} medya mesajı. Tek cümleyle anlatacağı şeyi üç çıkartma ve bir videoyla anlatıyor.`,
    (v) =>
      `Grubu kişisel bulut depolaması sanıyor. Şimdiye kadar ${num(v.mediaCount)} dosya yükledi.`,
  ],
  quiet: [
    (v) =>
      `Grupta olduğu söyleniyor. Kanıt olarak elimizde mesajların sadece ${percentOf(v.sharePercent)} var.`,
    (v) =>
      `%${v.sharePercent} payla grubun sessiz ortağı. Her şeyi okuyor, hiçbir şeye karışmıyor.`,
    () =>
      'Az yazıyor ama hepsini okuyor. Grubun en tehlikeli üyesi o olabilir.',
    (v) =>
      `Toplam katkısı %${v.sharePercent}. Konuşmuyor, gözlem yapıyor. Raporun kime gittiği bilinmiyor.`,
  ],
  average: [
    () =>
      'İstatistiklerinde göze batan tek bir şey yok. Jüri ona “grubun en istikrarlı üyesi” ödülünü uygun gördü.',
    (v) =>
      `${num(v.messages)} mesajla tam kararında. Ne olay çıkarıyor ne ortadan kayboluyor, şüphe çekecek kadar dengeli.`,
    () =>
      'Dalga geçecek tek bir veri bulamadık. Asıl şüpheli olan da bu kadar düzgün olması.',
    (v) =>
      `Grubun sigortası. Herkes dağıtırken o ${num(v.messages)} mesajla ortamı sakince topluyor.`,
    (v) =>
      `Rekoru yok, vukuatı yok. ${num(v.messages)} mesajla grubun en sorunsuz üyesi. Şimdilik.`,
  ],
};
