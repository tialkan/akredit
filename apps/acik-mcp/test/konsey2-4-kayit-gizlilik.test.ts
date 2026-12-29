// Konsey2 4 denetimi: n < 5'te gizlenen PÇ değeri, oranı ve payı aynı yanıttaki imzalı programKaydi'nden de
// okunamamalı. Küçük grubun PÇ satırları kayıtta sunucu anahtarıyla mühürlenir (kucukGrup); program_pc_hesapla açar.
// Takma adlar ve puanlar uydurmadır.

import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";

const SIMDI = () => new Date("2026-12-28T10:00:00Z");
const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: SIMDI });
};

/** Tek araç, tek ÇK (tam 100), ÇK1 → P1 katkı 3. */
function ders(dersKodu: string, puanlar: number[]) {
  return calistir("ck_pc_hesapla", {
    dersKodu,
    donem: "2026-2027 Güz",
    ciktilar: [{ kod: "CK1" }],
    araclar: [
      { id: "F", agirlik: 100, sorular: [{ no: "1", tamPuan: 100, eslemeler: [{ ciktiKod: "CK1", agirlik: 1 }] }] },
    ],
    puanlar: puanlar.map((puan, i) => ({ ogrenci: `ogr${i + 1}`, aracId: "F", soruNo: "1", puan })),
    matris: { CK1: { P1: 3 } },
  });
}
type Kayit = Record<string, unknown> & { pcSaglanmasi: Record<string, unknown>[]; kucukGrup?: string };
const kayit = (r: ReturnType<typeof calistir>) => (r.veri.sonuc as { programKaydi: Kayit }).programKaydi;
type P = {
  deger: number | null;
  esikGecenOrani: number | null;
  dersler: { dersKodu: string; deger: number | null }[];
};
const pc = (r: ReturnType<typeof calistir>) => (r.veri.sonuc as { pcSonuclari: P[] }).pcSonuclari[0];

describe("programKaydi: küçük grupta (n < 5) PÇ değeri açık yazılmaz", () => {
  it("n=1: öğrencinin PÇ değeri yanıtın hiçbir yerinde geçmez", () => {
    // Tek öğrenci 45,45 alır (45,45 / 100): PÇ değeri o öğrencinin puanıdır.
    const r = ders("GZL101", [45.45]);
    expect(r.hata).toBe(false);
    const k = kayit(r);
    expect(k.pcSaglanmasi).toEqual([]);
    expect(typeof k.kucukGrup).toBe("string");
    const metin = JSON.stringify(r.veri);
    expect(metin).not.toContain("45.45");
    expect(metin).not.toContain("45,45");
    // Mühürde rakam yok: kişisel veri taraması numara sanmasın, sayı gözle okunmasın.
    expect(k.kucukGrup).toMatch(/^[g-v]+$/u);
  });

  it("n=4: pay (3) ve payda (4) kayıtta açık değil", () => {
    // 50, 62, 70, 80; eşik 60 → 3/4 geçer.
    const k = kayit(ders("GZL102", [50, 62, 70, 80]));
    expect(k.pcSaglanmasi).toEqual([]);
    expect(JSON.stringify(k)).not.toMatch(/esikGecenSayisi|olculenOgrenciSayisi/u);
  });

  it("n=5: değer kayıtta açık kalır, mühür yok", () => {
    // 40, 50, 60, 70, 80 → ortalama 300/5 = 60.
    const k = kayit(ders("GZL103", [40, 50, 60, 70, 80]));
    expect(k.pcSaglanmasi[0]).toMatchObject({ pcKod: "P1", deger: 60, esikGecenSayisi: 3, olculenOgrenciSayisi: 5 });
    expect(k).not.toHaveProperty("kucukGrup");
  });

  it("mühürlü kayıt program hesabına girer; küçük dersin kendi değeri gösterilmez", () => {
    // A (n=2): 40, 80 → 60. B (n=5): 40, 50, 60, 70, 80 → 60. Eşit ağırlık: (60 + 60)/2 = 60.
    // Oran: A 1/2 geçer, B 3/5 → (1 + 3)/(2 + 5) = 4/7 ≈ 0,571; payda 7 < 10 → 0,55.
    const a = kayit(ders("GZL104", [40, 80]));
    const b = kayit(ders("GZL105", [40, 50, 60, 70, 80]));
    const r = calistir("program_pc_hesapla", { dersler: [{ kayit: a }, { kayit: b }] });
    expect(r.hata).toBe(false);
    const p = pc(r);
    expect(p?.deger).toBe(60);
    expect(p?.esikGecenOrani).toBe(0.55);
    expect(p?.dersler.find((d) => d.dersKodu === "GZL104")?.deger).toBeNull();
    expect(p?.dersler.find((d) => d.dersKodu === "GZL105")?.deger).toBe(60);
  });

  it("yalnız küçük derslerden ve toplam n < 5 ise program değeri ve oranı da gösterilmez", () => {
    const a = kayit(ders("GZL106", [45.45]));
    const r = calistir("program_pc_hesapla", { dersler: [{ kayit: a }] });
    expect(r.hata).toBe(false);
    expect(pc(r)).toMatchObject({ deger: null, esikGecenOrani: null });
    expect(JSON.stringify(r.veri)).not.toContain("45.45");
  });

  it("iki küçük ders toplam n ≥ 5: program değeri gösterilir", () => {
    // A (n=2): 40, 80 → 60. B (n=3): 30, 60, 90 → 60. Eşit ağırlık: 60. Oran (1 + 2)/5 = 0,6.
    const a = kayit(ders("GZL107", [40, 80]));
    const b = kayit(ders("GZL108", [30, 60, 90]));
    const r = calistir("program_pc_hesapla", { dersler: [{ kayit: a }, { kayit: b }] });
    expect(pc(r)).toMatchObject({ deger: 60, esikGecenOrani: 0.6 });
  });

  it("mühür değiştirilirse kayıt reddedilir", () => {
    const a = kayit(ders("GZL109", [40, 80]));
    const s = a.kucukGrup ?? "";
    const sahte = { ...a, kucukGrup: (s[0] === "g" ? "h" : "g") + s.slice(1) };
    expect(calistir("program_pc_hesapla", { dersler: [{ kayit: sahte }] }).hata).toBe(true);
    const { kucukGrup: _k, ...silinmis } = a;
    expect(calistir("program_pc_hesapla", { dersler: [{ kayit: silinmis }] }).hata).toBe(true);
  });
});
