// Küçük grupta gizleme (konsey 11): paylaşılan sonuçta tek öğrencinin puanı çıkarılamasın.
//   n < 5: dağılım alanları (en küçük, en büyük, çeyrekler) null, gizlilik notu yazılır.
//   n < 10: oranlar 5 puana (0,05) yuvarlanır.
// Hedef karşılaştırmaları dersiOlc'de yuvarlanmamış değerle yapılmıştır; bu işlev yalnız gösterimi değiştirir.
// Saf: girdiyi değiştirmez, kopya döner.

import type { DersOlcmeSonucu } from "./turler.ts";

export const GIZLEME_ESIGI = 5;
export const YUVARLAMA_ESIGI = 10;
export const GIZLILIK_NOTU = "Küçük grup: gizlilik için gösterilmedi.";

/** Oranı (0-1) en yakın 0,05'e yuvarlar. */
export function oranYuvarla5(x: number): number {
  return Math.round(x * 20) / 20;
}

export function kucukGrupGizle<T extends DersOlcmeSonucu>(s: T): T & { gizlilikNotu?: string } {
  const n = s.ogrenciSayisi;
  const oran = (x: number | null) => (x !== null && n < YUVARLAMA_ESIGI ? oranYuvarla5(x) : x);
  const ni = s.notIstatistikleri;
  const gizle = n < GIZLEME_ESIGI;
  return {
    ...s,
    ckBasarilari: s.ckBasarilari.map((c) => ({ ...c, esikGecenOrani: oran(c.esikGecenOrani) })),
    pcSaglanmasi: s.pcSaglanmasi.map((p) => ({ ...p, esikGecenOrani: oran(p.esikGecenOrani) })),
    notIstatistikleri: {
      ...ni,
      gecmeOrani: oran(ni.gecmeOrani),
      ...(gizle ? { enKucuk: null, enBuyuk: null, ceyrek1: null, ceyrek3: null } : {}),
    },
    ...(gizle ? { gizlilikNotu: GIZLILIK_NOTU } : {}),
  };
}
