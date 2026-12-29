// Program düzeyi PÇ aracı (program_pc_hesapla) ve ck_pc_hesapla'nın imzalı programKaydi'si. Örnek veriler uydurmadır.

import { HESAP_SURUMU } from "@akredit/olcme";
import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
import { programKaydiUret } from "../src/program-pc.ts";

const SIMDI = () => new Date("2026-12-23T10:00:00Z");
const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: SIMDI });
};

type Kayit = {
  dersKodu: string;
  donem: string;
  ogrenciSayisi: number;
  pcSaglanmasi: { pcKod: string; deger: number }[];
  imza: string;
};
type PcSonuc = {
  pcKod: string;
  deger: number;
  dersSayisi: number;
  hedefKarsilandi?: boolean;
  dersler: { dersKodu: string; dayanak: string }[];
};
type Sonuc = {
  pcSonuclari: PcSonuc[];
  olculmeyenPcler: string[];
  bulgular: { tur: string; pcKod?: string }[];
  kapsam: { hesapliDers: number; beyanliDers: number };
};

/**
 * Tek sorulu araçlarla altı öğrencilik ders. puanlar: ÇK kodu → [a, b] puanı (tam puan 10); o1-o3 a, o4-o6 b alır,
 * ortalama (a + b)/2 olur. Altı öğrenci: 5'ten az ölçülen PÇ satırı kayıtta mühürlenir (konsey2 4), burada açık kalır.
 */
function dersHesapla(
  dersKodu: string,
  puanlar: Record<string, [number, number]>,
  matris: Record<string, Record<string, number>>,
) {
  const ckler = Object.keys(puanlar);
  const r = calistir("ck_pc_hesapla", {
    dersKodu,
    donem: "2025-2026 Güz",
    ciktilar: ckler.map((kod) => ({ kod })),
    araclar: [
      {
        id: "f",
        agirlik: 100,
        sorular: ckler.map((ck, i) => ({ no: String(i + 1), tamPuan: 10, eslemeler: [{ ciktiKod: ck, agirlik: 1 }] })),
      },
    ],
    puanlar: ckler.flatMap((ck, i) =>
      [0, 0, 0, 1, 1, 1].map((j, o) => ({
        ogrenci: `o${o + 1}`,
        aracId: "f",
        soruNo: String(i + 1),
        puan: puanlar[ck]?.[j as 0 | 1] ?? null,
      })),
    ),
    matris,
  });
  expect(r.hata).toBe(false);
  return (r.veri.sonuc as { programKaydi: Kayit }).programKaydi;
}

// A: Ö1 = (8+4)/2·10 = %60 → P1 = 60.
const kayitA = () => dersHesapla("ORN101", { Ö1: [8, 4] }, { Ö1: { P1: 3 } });
// B: Ö1 = (9+7)/2·10 = %80 → P1 = 80; Ö2 = (6+4)/2·10 = %50 → P2 = 50.
const kayitB = () => dersHesapla("ORN202", { Ö1: [9, 7], Ö2: [6, 4] }, { Ö1: { P1: 3 }, Ö2: { P2: 4 } });

describe("ck_pc_hesapla programKaydi", () => {
  it("PÇ değerlerini taşır; imzada rakam yok (kişisel veri taraması kimlik sanmasın)", () => {
    const k = kayitA();
    expect(k).toMatchObject({ dersKodu: "ORN101", ogrenciSayisi: 6, pcSaglanmasi: [{ pcKod: "P1", deger: 60 }] });
    // Konsey 13 denetimi: önek rakamsız "ka." oldu (ilk biçimde "k1." idi); artık imzanın tamamı rakamsız.
    expect(k.imza).toMatch(/^ka\.[g-v]{32}$/u);
    expect(k.imza).not.toMatch(/\d/u);
    // Altı öğrencili, tek sorulu ders: az-ogrenci ve ck-tek-soru bulguları imzalı kayda zayıf dayanak olarak girer (konsey 12).
    expect(k).toMatchObject({ zayifDayanak: ["az-ogrenci", "ck-tek-soru"] });
  });

  it("matris yoksa kayıt yok", () => {
    const r = calistir("ck_pc_hesapla", {
      dersKodu: "ORN101",
      donem: "2025-2026 Güz",
      ciktilar: [{ kod: "Ö1" }],
      araclar: [
        { id: "f", agirlik: 100, sorular: [{ no: "1", tamPuan: 10, eslemeler: [{ ciktiKod: "Ö1", agirlik: 1 }] }] },
      ],
      puanlar: [{ ogrenci: "o1", aracId: "f", soruNo: "1", puan: 8 }],
    });
    expect(r.veri.sonuc).not.toHaveProperty("programKaydi");
  });
});

describe("program_pc_hesapla", () => {
  it("eşit ağırlık: P1 = (60 + 80) / 2 = 70; P2 yalnız B'de = 50", () => {
    const r = calistir("program_pc_hesapla", { dersler: [{ kayit: kayitA() }, { kayit: kayitB() }] });
    expect(r.hata).toBe(false);
    const s = r.veri.sonuc as Sonuc;
    expect(s.pcSonuclari.map((p) => [p.pcKod, p.deger, p.dersSayisi])).toEqual([
      ["P1", 70, 2],
      ["P2", 50, 1],
    ]);
    expect(s.kapsam).toMatchObject({ hesapliDers: 2, beyanliDers: 0 });
  });

  it("AKTS ağırlığı: P1 = (60·3 + 80·5) / 8 = 72,5", () => {
    const r = calistir("program_pc_hesapla", {
      agirlik: "akts",
      dersler: [
        { kayit: kayitA(), akts: 3 },
        { kayit: kayitB(), akts: 5 },
      ],
    });
    expect((r.veri.sonuc as Sonuc).pcSonuclari[0]?.deger).toBe(72.5);
  });

  it("hedef, ölçülmeyen ve tek derste ölçülen PÇ'yi bulur", () => {
    const r = calistir("program_pc_hesapla", {
      hedef: 65,
      programCiktilari: ["P1", "P2", "P3"],
      dersler: [{ kayit: kayitA() }, { kayit: kayitB() }],
    });
    const s = r.veri.sonuc as Sonuc;
    // P1 = 70 ≥ 65 karşılandı; P2 = 50 < 65 karşılanmadı ve tek derste; P3 hiçbir derste yok.
    expect(s.pcSonuclari.map((p) => p.hedefKarsilandi)).toEqual([true, false]);
    expect(s.olculmeyenPcler).toEqual(["P3"]);
    const turler = s.bulgular.map((b) => `${b.tur}:${b.pcKod ?? ""}`);
    expect(turler).toEqual(expect.arrayContaining(["hedef_alti:P2", "tek_ders:P2", "olculmedi:P3"]));
    expect(turler).not.toContain("hedef_alti:P1");
  });

  it("sayısı değiştirilmiş kaydı reddeder", () => {
    const k = kayitA();
    const sahte = { ...k, pcSaglanmasi: [{ ...k.pcSaglanmasi[0], deger: 95 }] };
    const r = calistir("program_pc_hesapla", { dersler: [{ kayit: sahte }, { kayit: kayitB() }] });
    expect(r.hata).toBe(true);
    expect(String(r.veri.hata)).toMatch(/ORN101.*doğrulanamadı/u);
  });

  it("beyan: sayılar kanıtta geçerse girer ve 'beyan' diye işaretlenir", () => {
    // P1 = (60 + 72,5) / 2 = 66,25 → 66,3 (bir ondalık).
    const r = calistir("program_pc_hesapla", {
      dersler: [
        { kayit: kayitA() },
        {
          beyan: {
            dersKodu: "ESK301",
            donem: "2024-2025 Bahar",
            ogrenciSayisi: 41,
            pcDegerleri: { P1: 72.5 },
            kanit: "2024-2025 Bahar ESK301 PÇ raporu: öğrenci sayısı 41. P1 sağlanma düzeyi %72,5.",
          },
        },
      ],
    });
    expect(r.hata).toBe(false);
    const s = r.veri.sonuc as Sonuc;
    expect(s.pcSonuclari[0]?.deger).toBe(66.3);
    expect(s.pcSonuclari[0]?.dersler.map((d) => d.dayanak).sort()).toEqual(["beyan", "hesap"]);
    expect(s.kapsam).toMatchObject({ hesapliDers: 1, beyanliDers: 1 });
    expect(s.bulgular.some((b) => b.tur === "beyan")).toBe(true);
  });

  it("beyan: kanıtta geçmeyen sayı reddedilir", () => {
    const r = calistir("program_pc_hesapla", {
      dersler: [
        {
          beyan: {
            dersKodu: "ESK301",
            donem: "2024-2025 Bahar",
            ogrenciSayisi: 41,
            pcDegerleri: { P1: 88 },
            kanit: "ESK301 PÇ raporu: öğrenci sayısı 41. P1 sağlanma düzeyi %72,5.",
          },
        },
      ],
    });
    expect(r.hata).toBe(true);
    expect(String(r.veri.hata)).toMatch(/P1 değeri \(88\)/u);
  });

  it("aynı ders iki kez, beyanlı derste katkı ağırlığı ve eksik AKTS reddedilir", () => {
    const a = kayitA();
    expect(calistir("program_pc_hesapla", { dersler: [{ kayit: a }, { kayit: a }] }).hata).toBe(true);
    const beyan = {
      beyan: {
        dersKodu: "ESK301",
        donem: "2024-2025 Bahar",
        ogrenciSayisi: 41,
        pcDegerleri: { P1: 72.5 },
        kanit: "öğrenci sayısı 41, P1 %72,5",
      },
    };
    const katki = calistir("program_pc_hesapla", { agirlik: "katki", dersler: [{ kayit: a }, beyan] });
    expect(String(katki.veri.hata)).toMatch(/katkı ağırlığı/u);
    const akts = calistir("program_pc_hesapla", {
      agirlik: "akts",
      dersler: [{ kayit: a, akts: 3 }, { kayit: kayitB() }],
    });
    expect(String(akts.veri.hata)).toMatch(/ORN202.*AKTS yok/u);
  });

  it("tekrarlayan ondalık iki haneye yuvarlanıp imzalanır; hedef yuvarlanmamış değerle karşılaştırılır", () => {
    // Ö1 = (7+6+7+7+6+7)/6·10 = 66,666… → kayıtta 66,67 (iki ondalık); program değeri bu kayıttan 66,67, gösterimde 66,7.
    const r = calistir("ck_pc_hesapla", {
      dersKodu: "ORN303",
      donem: "2025-2026 Güz",
      ciktilar: [{ kod: "Ö1" }],
      araclar: [
        { id: "f", agirlik: 100, sorular: [{ no: "1", tamPuan: 10, eslemeler: [{ ciktiKod: "Ö1", agirlik: 1 }] }] },
      ],
      // Altı öğrenci: 5'ten az ölçülen PÇ satırı kayıtta mühürlenirdi (konsey2 4).
      puanlar: [7, 6, 7, 7, 6, 7].map((puan, i) => ({ ogrenci: `o${i + 1}`, aracId: "f", soruNo: "1", puan })),
      matris: { Ö1: { P1: 2 } },
    });
    const k = (r.veri.sonuc as { programKaydi: Kayit }).programKaydi;
    expect(k.pcSaglanmasi[0]?.deger).toBe(66.67);
    // JSON gidiş-dönüşünden sonra da imza geçer (kopyalanıp yapıştırılan kayıt).
    const p = calistir("program_pc_hesapla", { hedef: 66.67, dersler: [{ kayit: JSON.parse(JSON.stringify(k)) }] });
    expect(p.hata).toBe(false);
    const s = p.veri.sonuc as Sonuc;
    expect(s.pcSonuclari[0]?.deger).toBe(66.7);
    expect(s.pcSonuclari[0]?.hedefKarsilandi).toBe(true);
  });

  it("hedef yuvarlanmamış değerle karşılaştırılır: 64,965 gösterimde 65 ama hedef 65'i karşılamaz", () => {
    // (64,95 + 64,98) / 2 = 64,965 → bir ondalık 65; 64,965 < 65.
    const beyan = (kod: string, v: number) => ({
      beyan: {
        dersKodu: kod,
        donem: "2024-2025 Bahar",
        ogrenciSayisi: 30,
        pcDegerleri: { P1: v },
        kanit: `${kod}: öğrenci 30, P1 ${v}`,
      },
    });
    const s = calistir("program_pc_hesapla", { hedef: 65, dersler: [beyan("A1", 64.95), beyan("B1", 64.98)] }).veri
      .sonuc as Sonuc;
    expect(s.pcSonuclari[0]?.deger).toBe(65);
    expect(s.pcSonuclari[0]?.hedefKarsilandi).toBe(false);
  });

  it("kayan nokta artığı hedefi düşürmez: (60,3 + 69,1 + 65,6) / 3 = 65 hedef 65'i karşılar", () => {
    // Elle: 195 / 3 = 65. Kayan noktada 64,99999999999999 çıkar; esikGecti (1e-9) bunu 65 sayar.
    const beyan = (kod: string, v: number) => ({
      beyan: {
        dersKodu: kod,
        donem: "2024-2025 Bahar",
        ogrenciSayisi: 30,
        pcDegerleri: { P1: v },
        kanit: `${kod}: öğrenci 30, P1 ${v}`,
      },
    });
    const s = calistir("program_pc_hesapla", {
      hedef: 65,
      dersler: [beyan("A1", 60.3), beyan("B1", 69.1), beyan("C1", 65.6)],
    }).veri.sonuc as Sonuc;
    expect((60.3 + 69.1 + 65.6) / 3).toBeLessThan(65);
    expect(s.pcSonuclari[0]?.hedefKarsilandi).toBe(true);
    expect(s.bulgular.some((x) => x.tur === "hedef_alti")).toBe(false);
  });

  it("aynı çıktının farklı yazımı uyarılır", () => {
    const a = dersHesapla("ORN101", { Ö1: [8, 4] }, { Ö1: { P1: 3 } });
    const b = dersHesapla("ORN202", { Ö1: [9, 7] }, { Ö1: { PÇ1: 3 } });
    const s = calistir("program_pc_hesapla", { dersler: [{ kayit: a }, { kayit: b }] }).veri.sonuc as Sonuc;
    expect(s.bulgular.some((x) => x.tur === "kod_yazimi")).toBe(true);
  });
});

describe("program_pc_hesapla: sürüm, katkı ağırlığı, zayıf dayanak (konsey 12)", () => {
  const uret = (dersKodu: string, hesapSurumu: string, ek: Partial<Parameters<typeof programKaydiUret>[0]> = {}) =>
    programKaydiUret({
      dersKodu,
      donem: "2025-2026 Güz",
      ogrenciSayisi: 30,
      hesapSurumu,
      aracAgirligiKullan: false,
      esik: 60,
      bulgular: [],
      pcSaglanmasi: [{ pcKod: "P1", deger: 70, katkiToplami: 3, ckSayisi: 1, n: 30 } as never],
      ...ek,
    });

  it("farklı hesap sürümlü kayıtlar surum_karisik verir, eski sürüm tanınır", () => {
    const a = uret("ORN101", "olcme-1.0.0");
    const b = uret("ORN202", "olcme-1.1.0");
    const s = calistir("program_pc_hesapla", { dersler: [{ kayit: a }, { kayit: b }] }).veri.sonuc as Sonuc;
    const turler = s.bulgular.map((x) => x.tur);
    expect(turler).toContain("surum_karisik");
    expect(turler).toContain("eski_surum");
  });

  it("güncel sürümlü kayıtta eski sürüm ve sürüm karışımı yok", () => {
    const s = calistir("program_pc_hesapla", {
      dersler: [{ kayit: uret("ORN101", HESAP_SURUMU) }, { kayit: uret("ORN202", HESAP_SURUMU) }],
    }).veri.sonuc as Sonuc;
    const turler = s.bulgular.map((x) => x.tur);
    expect(turler).not.toContain("surum_karisik");
    expect(turler).not.toContain("eski_surum");
    expect(turler).not.toContain("zayif_dayanak");
  });

  it("katkı ağırlığı ortalama hücre: A (6 ÇK × 3) → 3, B (2 ÇK × 5) → 5", () => {
    const a = uret("ORN101", HESAP_SURUMU, {
      pcSaglanmasi: [{ pcKod: "P1", deger: 60, katkiToplami: 18, ckSayisi: 6 } as never],
    });
    const b = uret("ORN202", HESAP_SURUMU, {
      pcSaglanmasi: [{ pcKod: "P1", deger: 80, katkiToplami: 10, ckSayisi: 2 } as never],
    });
    const s = calistir("program_pc_hesapla", { agirlik: "katki", dersler: [{ kayit: a }, { kayit: b }] }).veri
      .sonuc as { pcSonuclari: { deger: number; dersler: { agirlik: number }[] }[] };
    expect(s.pcSonuclari[0]?.dersler.map((d) => d.agirlik)).toEqual([3, 5]);
    // (60·3 + 80·5) / 8 = 72,5
    expect(s.pcSonuclari[0]?.deger).toBe(72.5);
  });

  it("10'dan az öğrencili ders ve kayıttaki zayıflık işaretleri zayıf dayanak bulgusu verir", () => {
    const az = uret("ORN101", HESAP_SURUMU, { ogrenciSayisi: 8 });
    const tekSoru = uret("ORN202", HESAP_SURUMU, {
      bulgular: [{ duzey: "bilgi", kural: "ck-tek-soru", konu: "Ö1", aciklama: "" } as never],
    });
    const s = calistir("program_pc_hesapla", { dersler: [{ kayit: az }, { kayit: tekSoru }] }).veri.sonuc as {
      bulgular: { tur: string; aciklama: string }[];
    };
    const zayif = s.bulgular.filter((x) => x.tur === "zayif_dayanak");
    expect(zayif.map((x) => x.aciklama.slice(0, 7))).toEqual(["ORN101 ", "ORN202 "]);
  });

  it("kayıttan zayıflık işareti silinirse imza geçmez", () => {
    const k = uret("ORN101", HESAP_SURUMU, {
      bulgular: [{ duzey: "uyari", kural: "arac-dusuk-guvenirlik", konu: "f", aciklama: "" } as never],
    });
    expect(k?.zayifDayanak).toEqual(["arac-dusuk-guvenirlik"]);
    const { zayifDayanak: _z, ...silinmis } = k as NonNullable<typeof k>;
    const r = calistir("program_pc_hesapla", { dersler: [{ kayit: silinmis }] });
    expect(r.hata).toBe(true);
  });

  it("tekrar anahtarı kodu ve dönemi kırpıp tr-TR küçük harfe indirir (konsey3 14)", () => {
    const a = kayitA();
    const beyan = (dersKodu: string, donem: string) => ({
      beyan: { dersKodu, donem, ogrenciSayisi: 41, pcDegerleri: { P1: 72.5 }, kanit: "öğrenci sayısı 41, P1 %72,5" },
    });
    const r = calistir("program_pc_hesapla", {
      dersler: [{ kayit: a }, beyan("BIL101", "2024-2025 Bahar"), beyan("bil101 ", " 2024-2025 bahar")],
    });
    expect(r.hata).toBe(true);
    expect(String(r.veri.hata)).toMatch(/iki kez/u);
    // Türkçe büyük İ küçük i'ye iner: "İST101" ile "ist101" aynı derstir.
    const t = calistir("program_pc_hesapla", {
      dersler: [beyan("İST101", "2024-2025 Bahar"), beyan("ist101", "2024-2025 Bahar")],
    });
    expect(String(t.veri.hata)).toMatch(/iki kez/u);
  });

  it("40 öğrencili derste PÇ'yi 3 öğrenci ölçüyorsa az-öğrenci zayıflığı verilir (konsey3 14)", () => {
    // Ö1'i ölçen f aracına 40 öğrencinin hepsi, Ö2'yi ölçen g aracına yalnız ilk 3 öğrenci girer (girmeyen sıfır
    // sayılmaz); P2 satırının ölçülen öğrencisi 3 (< 10), dersin öğrencisi 40 (≥ 10).
    const ogrenciler = Array.from({ length: 40 }, (_, i) => `o${i + 1}`);
    const r = calistir("ck_pc_hesapla", {
      dersKodu: "ORN404",
      donem: "2025-2026 Güz",
      ciktilar: [{ kod: "Ö1" }, { kod: "Ö2" }],
      araclar: [
        { id: "f", agirlik: 50, sorular: [{ no: "1", tamPuan: 10, eslemeler: [{ ciktiKod: "Ö1", agirlik: 1 }] }] },
        { id: "g", agirlik: 50, sorular: [{ no: "1", tamPuan: 10, eslemeler: [{ ciktiKod: "Ö2", agirlik: 1 }] }] },
      ],
      puanlar: ogrenciler.flatMap((ogrenci, i) => [
        { ogrenci, aracId: "f", soruNo: "1", puan: 7 },
        ...(i < 3 ? [{ ogrenci, aracId: "g", soruNo: "1", puan: 8 }] : []),
      ]),
      matris: { Ö1: { P1: 3 }, Ö2: { P2: 3 } },
    });
    expect(r.hata).toBe(false);
    const kayit = (r.veri.sonuc as { programKaydi: Kayit & { zayifDayanak: string[] } }).programKaydi;
    // Ön koşul: düzeltmeden önce az-ogrenci kayıttan da ders öğrenci sayısından da gelmiyordu.
    expect(kayit.ogrenciSayisi).toBe(40);
    expect(kayit.zayifDayanak).not.toContain("az-ogrenci");
    const p = calistir("program_pc_hesapla", { dersler: [{ kayit }] });
    expect(p.hata).toBe(false);
    const bulgular = (p.veri.sonuc as { bulgular: { tur: string; aciklama: string }[] }).bulgular;
    const zayif = bulgular.find((b) => b.tur === "zayif_dayanak");
    expect(zayif?.aciklama).toMatch(/ORN404.*10'dan az öğrenci/u);
  });
});
