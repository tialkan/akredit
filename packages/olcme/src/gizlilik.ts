// Küçük grupta gizleme (konsey 11): paylaşılan sonuçta tek öğrencinin puanı çıkarılamasın.
// Her oranın kendi n'ine bakılır: ÇK için o ÇK'nın ölçüldüğü öğrenci sayısı (c.n), PÇ için
// olculenOgrenciSayisi, ders notu için ogrenciSayisi (konsey 11 denetimi: hepsi ders n'ine bakıyordu).
//   n < 5: dağılım alanları null: ortalama, ortanca, standart sapma; ders notunda ayrıca en küçük,
//          en büyük ve çeyrekler. Gizlilik notu yazılır. (n=1'de ortalama doğrudan o öğrencinin puanıdır.)
//   n < 10: oran 5 puana (0,05) yuvarlanır ve oranın payı (esikGecenSayisi) null olur; pay yanında
//          kalsaydı kesin oran pay/n'den yeniden hesaplanırdı.
//   PÇ'de n < 5: değer (deger), oran ve pay null olur (konsey2 4).
// Sınır: n < 20'de 0,05 adımı 1/n'den küçük olduğundan, n bilinirse yuvarlanmış oran payı yine tek
// değere indirir. Yuvarlama sayıyı gizlemez, kesinliği gösterimden kaldırır; tek öğrenciyi koruyan n < 5
// gizlemesidir. İmzalı kayıt (programKaydi, apps/acik-mcp) n < 5 PÇ satırını açık yazmaz, sunucu anahtarıyla
// mühürler; program hesabı açar ve küçük dersin kendi değerini göstermez (konsey2 4 denetimi).
// Hedef karşılaştırmaları dersiOlc'de yuvarlanmamış değerle yapılmıştır; bu işlev yalnız gösterimi değiştirir.
// Saf: girdiyi değiştirmez, kopya döner.

import type { CkBasarisi, DersOlcmeSonucu, NotIstatistikleri, PcSaglanmasi } from "./turler.ts";

export const GIZLEME_ESIGI = 5;
export const YUVARLAMA_ESIGI = 10;
export const GIZLILIK_NOTU = "Küçük grup: gizlilik için gösterilmedi.";

/** Oranı (0-1) en yakın 0,05'e yuvarlar. */
export function oranYuvarla5(x: number): number {
  return Math.round(x * 20) / 20;
}

type Gizli<T, K extends keyof T> = Omit<T, K> & { [P in K]: T[P] | null };

export type GizliCkBasarisi = Gizli<CkBasarisi, "esikGecenSayisi">;
export type GizliPcSaglanmasi = Gizli<PcSaglanmasi, "esikGecenSayisi">;

export type GizliDersSonucu<T extends DersOlcmeSonucu> = Omit<T, "ckBasarilari" | "pcSaglanmasi"> & {
  ckBasarilari: GizliCkBasarisi[];
  pcSaglanmasi: GizliPcSaglanmasi[];
  notIstatistikleri: NotIstatistikleri;
  gizlilikNotu?: string;
};

function oranGizle(oran: number | null, n: number): number | null {
  return oran !== null && n < YUVARLAMA_ESIGI ? oranYuvarla5(oran) : oran;
}

const DAGILIM_YOK = { ortalama: null, ortanca: null, standartSapma: null } as const;

export function kucukGrupGizle<T extends DersOlcmeSonucu>(s: T): GizliDersSonucu<T> {
  let gizlendi = false;
  const ckBasarilari = s.ckBasarilari.map((c): GizliCkBasarisi => {
    const kucuk = c.n < GIZLEME_ESIGI;
    if (kucuk) gizlendi = true;
    return {
      ...c,
      ...(kucuk ? DAGILIM_YOK : {}),
      esikGecenSayisi: c.n < YUVARLAMA_ESIGI ? null : c.esikGecenSayisi,
      esikGecenOrani: oranGizle(c.esikGecenOrani, c.n),
    };
  });
  const pcSaglanmasi = s.pcSaglanmasi.map((p): GizliPcSaglanmasi => {
    const n = p.olculenOgrenciSayisi;
    // n < 5'te PÇ değeri de gizlenir: n=1'de değer o öğrencinin ÇK puanlarından gelir (konsey2 4).
    if (n < GIZLEME_ESIGI) {
      gizlendi = true;
      return { ...p, deger: null, esikGecenSayisi: null, esikGecenOrani: null };
    }
    return {
      ...p,
      esikGecenSayisi: n < YUVARLAMA_ESIGI ? null : p.esikGecenSayisi,
      esikGecenOrani: oranGizle(p.esikGecenOrani, n),
    };
  });
  const ni = s.notIstatistikleri;
  const n = s.ogrenciSayisi;
  const dersKucuk = n < GIZLEME_ESIGI;
  if (dersKucuk) gizlendi = true;
  return {
    ...s,
    ckBasarilari,
    pcSaglanmasi,
    notIstatistikleri: {
      ...ni,
      gecmeOrani: oranGizle(ni.gecmeOrani, n),
      ...(dersKucuk ? { ...DAGILIM_YOK, enKucuk: null, enBuyuk: null, ceyrek1: null, ceyrek3: null } : {}),
    },
    ...(gizlendi ? { gizlilikNotu: GIZLILIK_NOTU } : {}),
  };
}
