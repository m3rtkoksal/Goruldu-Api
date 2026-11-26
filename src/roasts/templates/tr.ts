import {
  formatDurationTr as duration,
  formatNumberTr as num,
  formatPercentPossessiveTr as percentOf,
} from './format.js';
import type { TemplateSet } from './types.js';

export const TR_TEMPLATES: TemplateSet = {
  topTalker: [
    (v) =>
      `${num(v.messages)} mesaj, sohbetin %${v.sharePercent}'i. Grup susunca cümleyi o bitiriyor.`,
    (v) =>
      `Sohbetin ${percentOf(v.sharePercent)} onun. Sayaç ${num(v.messages)} mesajı gösteriyor.`,
    (v) =>
      `Grubun ana karakteri. ${num(v.messages)} mesaj, geri kalanlar figüran.`,
    (v) =>
      `${num(v.messages)} mesaj yolladı. Devamını kimse istemedi, o yine de yazdı.`,
  ],
  slowReplier: [
    (v) =>
      `Ortalama cevap süresi ${duration(v.replyMinutes)}. Görüldü anında, cevap dolambaçlı yoldan geliyor.`,
    (v) =>
      `Cevap ortalama ${duration(v.replyMinutes)} sonra düşüyor. Bildirim o sırada çoktan pes etmiş oluyor.`,
    (v) =>
      `Okumakla yazmak arasında ${duration(v.replyMinutes)} var. Asıl cevap o ara.`,
    (v) =>
      `Ortalama gecikme ${duration(v.replyMinutes)}. Acil haber bu kişiyi beklemesin.`,
  ],
  planBreaker: [
    (v) =>
      `${num(v.planBreaks)} plan iptal. Grup ona yer ayırmayı bıraktı.`,
    (v) =>
      `“Gelemiyorum” ${num(v.planBreaks)} kez yazılmış. Plan, işin isteğe bağlı kısmıymış.`,
    (v) =>
      `${num(v.planBreaks)} kez son anda çıktı. Katılım, kendi eliyle çürüttüğü bir söylenti.`,
    (v) =>
      `${num(v.planBreaks)} kez geri adım. Takvim artık onu hesaba katmıyor.`,
  ],
  ghost: [
    (v) =>
      `${num(v.silenceDays)} gün tek kelime yok. Sohbet vedasız devam etti.`,
    (v) =>
      `En uzun kayboluş ${num(v.silenceDays)} gün. Dönüş var, açıklama yok.`,
    (v) =>
      `Üst üste ${num(v.silenceDays)} gün sessizlik. Grup yeri yine de boş bırakmadı.`,
    (v) =>
      `${num(v.silenceDays)} gün ortada yoktu. Tek duyuru, bu rekorun kendisi.`,
  ],
  nightOwl: [
    (v) =>
      `Mesajlarının ${percentOf(v.nightPercent)} gece yarısı ile sabah dört arasında.`,
    (v) =>
      `Ücretsiz gece vardiyası. Yazdıklarının ${percentOf(v.nightPercent)} gece yarısından sonra.`,
    (v) =>
      `Mesajlarının ${percentOf(v.nightPercent)} grup uyurken düşüyor.`,
    (v) =>
      `Grubun gece yarısı müdavimi. Satırlarının ${percentOf(v.nightPercent)} o aralıkta.`,
  ],
  capsLock: [
    (v) =>
      `${num(v.capsCount)} mesaj baştan sona büyük harf. Ses, metnin parçası.`,
    (v) =>
      `Caps Lock ${num(v.capsCount)} mesaj boyunca açık kaldı. Kendince sadece vurgu.`,
    (v) =>
      `${num(v.capsCount)} mesaj tamamen büyük harf. Ses kaydına gerek yok, yazı zaten yüksek.`,
    (v) =>
      `${num(v.capsCount)} mesajda küçük harf hiç sıra gelmedi.`,
  ],
  monologue: [
    (v) =>
      `Araya kimse giremeden art arda ${num(v.monologue)} mesaj.`,
    (v) =>
      `${num(v.monologue)} mesajlık cevapsız seri. Bir konuşmacı, bir sürü balon.`,
    (v) =>
      `Üst üste ${num(v.monologue)} mesaj. Tek cümle tek balona sığmıyor.`,
    (v) =>
      `${num(v.monologue)} mesaj art arda. O aralıkta grup seyirciydi.`,
  ],
  drama: [
    (v) =>
      `${num(v.dramaCount)} mesajda “!!” ya da “??” var. Sıradan haber dayanamıyor.`,
    (v) =>
      `Ünlem ve soru işareti ${num(v.dramaCount)} mesajda üst üste binmiş.`,
    (v) =>
      `${num(v.dramaCount)} mesaj son dakika haberi gibi işaretlenmiş.`,
    (v) =>
      `Tek işaret yetmiyor. ${num(v.dramaCount)} mesajda en az iki tane var.`,
  ],
  laugher: [
    (v) =>
      `${num(v.laughCount)} mesaj sadece gülmekten ibaret. Espriye tam boy cevap buymuş.`,
    (v) =>
      `Yazıyla ${num(v.laughCount)} kez güldü. Grubun en sağlam seyircisi.`,
    (v) =>
      `${num(v.laughCount)} gülme mesajı. Esprinin kendisi isteğe bağlı, “haha” değil.`,
    (v) =>
      `${num(v.laughCount)} kez cevap yalnızca kahkaha. Grubun gülme efekti o.`,
  ],
  media: [
    (v) =>
      `${num(v.mediaCount)} fotoğraf, video ve çıkartma. Yazmak, atladığı seçenek.`,
    (v) =>
      `${num(v.mediaCount)} medya mesajı. Cümle daha kısa olurdu, o dosyayı yolladı.`,
    (v) =>
      `Grubun arşivi: ${num(v.mediaCount)} fotoğraf, video ve çıkartma.`,
    (v) =>
      `Sohbete ${num(v.mediaCount)} dosya bırakıldı. Hafıza dolmasının bir adı var.`,
  ],
  quiet: [
    (v) =>
      `Mesajların ${percentOf(v.sharePercent)}. Listede var, sohbette yok denecek kadar az.`,
    (v) =>
      `Payı %${v.sharePercent}. Okuyor, üstüne bir şey bırakmıyor.`,
    (v) =>
      `%${v.sharePercent}, fazlası yok. Orada, iz bırakmamaya özen gösteriyor.`,
    (v) =>
      `Toplam katkı %${v.sharePercent}. Gerisi dinlemek.`,
  ],
  average: [
    (v) =>
      `${num(v.messages)} mesaj, tam ortada. Ne rekor var ne kayboluş.`,
    (v) =>
      `${num(v.messages)} mesajla sabit. Ne sıçrama var ne eksilme.`,
    (v) =>
      `${num(v.messages)} mesaj, göze batan bir sayı yok. Grubun düzgün olanı.`,
    (v) =>
      `Uç yok. ${num(v.messages)} mesaj, sonra duruyor.`,
  ],
};
