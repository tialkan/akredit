// Konsey 11: ck_pc_hesapla'da öğrenci düzeyinde PÇ oranı, oran hedefi, araç ağırlığı seçeneği ve küçük grupta gizleme;
// program_pc_hesapla'da oranın pay ve paydalar toplanarak birleşmesi. Takma adlar ve puanlar uydurmadır.

import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
import { surecImzasi } from "../src/kaynak-dogrula.ts";

const SIMDI = () => new Date("2026-12-28T10:00:00Z");
const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: SIMDI });
};

type Kayit = Record<string, unknown> & {
  kucukGrup?: string;
  pcSaglanmasi: { pcKod: string; deger: number; esikGecenSayisi?: number; olculenOgrenciSayisi?: number }[];
};

/** Tek araç, tek ÇK (tam 100), ÇK1 → P1 katkı 3. */
function ders(dersKodu: string, puanlar: number[], ek: Record<string, unknown> = {}) {
  return calistir("ck_pc_hesapla", {
    dersKodu,
    donem: "2026-2027 Güz",
    ciktilar: [{ kod: "CK1" }],
    araclar: [
      { id: "F", agirlik: 100, sorular: [{ no: "1", tamPuan: 100, eslemeler: [{ ciktiKod: "CK1", agirlik: 1 }] }] },
    ],
    puanlar: puanlar.map((puan, i) => ({ ogrenci: `ogr${i + 1}`, aracId: "F", soruNo: "1", puan })),
    matris: { CK1: { P1: 3 } },
    ...ek,
  });
}

describe("ck_pc_hesapla: öğrenci düzeyinde PÇ oranı", () => {
  // PÇ puanları 50, 62, 70, 80; eşik 60 → 62, 70, 80 geçer: 3/4.
  const r = ders("ORN401", [50, 62, 70, 80]);
  const s = r.veri.sonuc as {
    pcSaglanmasi: { esikGecenSayisi: number | null; olculenOgrenciSayisi: number; esikGecenOrani: number | null }[];
    notIstatistikleri: { ceyrek1: number | null; ceyrek3: number | null; enKucuk: number | null };
    gizlilikNotu?: string;
    aracAgirligiKullan: boolean;
    programKaydi: Kayit;
  };

  it("oran 3/4 ve imzalı kayıtta pay/payda", () => {
    expect(r.hata).toBe(false);
    // Paylaşılan sonuçta payda 4 < 10: pay gösterilmez (pay ile payda yan yana kesin oranı verir; konsey 11
    // denetimi). Payda 4 < 5: oran ve PÇ değeri de gizlenir (konsey2 4). İmzalı kayıtta da açık değil, mühürlü
    // (konsey2 4 denetimi); pay ve payda program birleştirmesinde (aşağıda Σ 4/10) sınanır.
    expect(s.pcSaglanmasi[0]).toMatchObject({
      esikGecenSayisi: null,
      olculenOgrenciSayisi: 4,
      esikGecenOrani: null,
      deger: null,
    });
    expect(s.programKaydi.pcSaglanmasi).toEqual([]);
    expect(typeof s.programKaydi.kucukGrup).toBe("string");
    expect(JSON.stringify(s.programKaydi)).not.toMatch(/esikGecenSayisi|olculenOgrenciSayisi/u);
    expect(s.programKaydi).toMatchObject({ aracAgirligiKullan: false, esik: 60 });
  });

  it("n=4: çeyrekler ve en küçük gösterilmez", () => {
    expect(s.notIstatistikleri.ceyrek1).toBeNull();
    expect(s.notIstatistikleri.ceyrek3).toBeNull();
    expect(s.notIstatistikleri.enKucuk).toBeNull();
    expect(s.gizlilikNotu).toBe("Küçük grup: gizlilik için gösterilmedi.");
  });

  it("yanıtta takma ad ve 'mezun' sözcüğü yok", () => {
    const metin = JSON.stringify(r.veri);
    expect(metin).not.toMatch(/ogr[1-4]/u);
    expect(metin.toLocaleLowerCase("tr")).not.toContain("mezun");
  });

  it("araç ağırlığı varsayılan kapalı; yöntem sonuçta yazılır", () => {
    expect(s.aracAgirligiKullan).toBe(false);
  });
});

describe("ck_pc_hesapla: araç ağırlığı (psikometri örneği)", () => {
  // Kısa sınav %30 (tam 10, alınan 10), final %70 (tam 100, alınan 40), ikisi de ÇK1'e eşli.
  //   false: (10 + 40)/110 = 45,45   true: (30·1 + 70·0,4)/100 = 58,0
  const girdi = (aracAgirligiKullan?: boolean) => ({
    dersKodu: "PS101",
    donem: "2026-2027 Güz",
    ciktilar: [{ kod: "CK1" }],
    araclar: [
      { id: "K", agirlik: 30, sorular: [{ no: "1", tamPuan: 10, eslemeler: [{ ciktiKod: "CK1", agirlik: 1 }] }] },
      { id: "F", agirlik: 70, sorular: [{ no: "1", tamPuan: 100, eslemeler: [{ ciktiKod: "CK1", agirlik: 1 }] }] },
    ],
    // Beş öğrenci aynı puanları alır: ortalama tek öğrencininkiyle aynı, n = 5 olduğundan kayıtta açık yazılır.
    puanlar: ["o1", "o2", "o3", "o4", "o5"].flatMap((ogrenci) => [
      { ogrenci, aracId: "K", soruNo: "1", puan: 10 },
      { ogrenci, aracId: "F", soruNo: "1", puan: 40 },
    ]),
    matris: { CK1: { P1: 2 } },
    ...(aracAgirligiKullan === undefined ? {} : { aracAgirligiKullan }),
  });
  // Değer imzalı kayıttan okunur (iki ondalığa yuvarlı): tek ÇK, P1 = ÇK1. 500/11 = 45,4545… → 45,45.
  const ck1 = (r: ReturnType<typeof calistir>) =>
    (r.veri.sonuc as { programKaydi: Kayit }).programKaydi.pcSaglanmasi[0]?.deger;
  const paylasilan = (r: ReturnType<typeof calistir>) =>
    (r.veri.sonuc as { pcSaglanmasi: { deger: number | null }[] }).pcSaglanmasi[0]?.deger;

  it("false (varsayılan) 45,5; true 58,0 ve kayıtta yazılır", () => {
    expect(ck1(calistir("ck_pc_hesapla", girdi()))).toBe(45.45);
    expect(ck1(calistir("ck_pc_hesapla", girdi(false)))).toBe(45.45);
    // n = 5: paylaşılan sonuçta da değer gösterilir (bir ondalık değil, ham değer; yuvarlama kayıttadır).
    expect(paylasilan(calistir("ck_pc_hesapla", girdi()))).toBeCloseTo(500 / 11, 10);
    const t = calistir("ck_pc_hesapla", girdi(true));
    expect(ck1(t)).toBe(58);
    expect((t.veri.sonuc as { programKaydi: Kayit }).programKaydi.aracAgirligiKullan).toBe(true);
  });
});

describe("ck_pc_hesapla: oran hedefi", () => {
  it("ortalama 62 ama %45 eşik altı: hedef %70 karşılanmadı", () => {
    // 9 öğrenci 40, 11 öğrenci 80 → ortalama (360 + 880)/20 = 62; geçen 11/20 = %55 < %70.
    const r = ders("ORN402", [...Array(9).fill(40), ...Array(11).fill(80)], { oranHedefi: 70 });
    const c = (r.veri.sonuc as { ckBasarilari: { ortalama: number; oranHedefiKarsilandi: boolean }[] }).ckBasarilari[0];
    expect(c?.ortalama).toBeCloseTo(62, 10);
    expect(c?.oranHedefiKarsilandi).toBe(false);
  });
});

describe("program_pc_hesapla: oran pay ve paydalar toplanarak", () => {
  const kayit = (r: ReturnType<typeof calistir>) => (r.veri.sonuc as { programKaydi: Kayit }).programKaydi;
  // A: 3/4 geçer. B: 6 öğrenciden 1'i geçer (70; diğerleri 30). Program: (3 + 1)/(4 + 6) = 0,4.
  const a = () => kayit(ders("ORN401", [50, 62, 70, 80]));
  const b = () => kayit(ders("ORN403", [70, 30, 30, 30, 30, 30]));
  type P = {
    esikGecenSayisi: number | null;
    olculenOgrenciSayisi: number;
    esikGecenOrani: number | null;
    oranDersSayisi: number;
    oranHedefiKarsilandi?: boolean;
  };

  it("Σpay/Σpayda; oran hedefi karşılaştırılır", () => {
    const r = calistir("program_pc_hesapla", { oranHedefi: 50, dersler: [{ kayit: a() }, { kayit: b() }] });
    expect(r.hata).toBe(false);
    const s = r.veri.sonuc as { pcSonuclari: P[]; bulgular: { tur: string }[] };
    // payda 10 (< 10 değil): yuvarlanmaz, 0,4.
    expect(s.pcSonuclari[0]).toMatchObject({
      esikGecenSayisi: 4,
      olculenOgrenciSayisi: 10,
      esikGecenOrani: 0.4,
      oranDersSayisi: 2,
      oranHedefiKarsilandi: false,
    });
    expect(s.bulgular.map((x) => x.tur)).toContain("oran_hedef_alti");
  });

  it("pay değiştirilmiş kayıt reddedilir", () => {
    // A (n=4) kaydında açık satır yok (mühürlü); açık pay B'de (n=6, 1 geçer).
    const k = b();
    const p0 = k.pcSaglanmasi[0];
    expect(p0).toMatchObject({ esikGecenSayisi: 1, olculenOgrenciSayisi: 6 });
    const sahte = { ...k, pcSaglanmasi: [{ ...p0, esikGecenSayisi: 4 }] };
    expect(calistir("program_pc_hesapla", { dersler: [{ kayit: sahte }] }).hata).toBe(true);
  });

  it("eski biçimli kayıt (pay/paydasız) hâlâ doğrulanır, orana katılmaz", () => {
    const govde = {
      dersKodu: "ESK100",
      donem: "2025-2026 Bahar",
      ogrenciSayisi: 12,
      hesapSurumu: "olcme-1.1.0",
      pcSaglanmasi: [{ pcKod: "P1", deger: 70, katkiToplami: 3, ckSayisi: 1 }],
    };
    // Eski imza metni (olcme-1.1.0 dönemindeki biçim): beş alan, PÇ başına dört değer.
    const metin = JSON.stringify([
      govde.dersKodu,
      govde.donem,
      govde.ogrenciSayisi,
      govde.hesapSurumu,
      govde.pcSaglanmasi.map((p) => [p.pcKod, p.deger, p.katkiToplami, p.ckSayisi]),
    ]);
    const eski = { ...govde, imza: surecImzasi("akredit-program-kaydi-1", metin) };
    const r = calistir("program_pc_hesapla", { dersler: [{ kayit: eski }, { kayit: a() }] });
    expect(r.hata).toBe(false);
    const p = (r.veri.sonuc as { pcSonuclari: P[] }).pcSonuclari[0];
    // Yalnız A orana girer: 3/4. Payda 4 < 10: pay gösterilmez (konsey 11 denetimi); payda 4 < 5: oran da
    // gösterilmez, A'nın kendi oranı olurdu (konsey2 4 denetimi).
    expect(p).toMatchObject({ esikGecenSayisi: null, olculenOgrenciSayisi: 4, oranDersSayisi: 1 });
    expect(p?.esikGecenOrani).toBeNull();
  });
});
