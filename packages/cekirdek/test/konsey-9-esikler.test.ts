// Konsey 9: Bologna kuralları türlerine ayrılır, eşikler tek dosyada durur.
import { describe, expect, it } from "vitest";
import type { BolognaOkunanDers, BolognaVerisi } from "../src/index.ts";
import {
  BOLOGNA_ESIKLERI,
  bolognaDenetle,
  engelMi,
  kurumAraligi,
  kurumAraligindaMi,
  kurumOranAraligi,
  taslakDenetle,
  turuneGoreDuzey,
} from "../src/index.ts";
import { ornekTaslak } from "./cli.ts";

const guncel = (t: Parameters<typeof taslakDenetle>[0], s: Parameters<typeof taslakDenetle>[1] = {}) =>
  taslakDenetle(t, { kuralSeti: "guncel", ...s });

describe("konsey 9: kural türleri ve eşikler", () => {
  it("Yetkinlik çıktısı olmayan ders hata almaz, uyarı alır", () => {
    const t = ornekTaslak();
    t.ciktilar = t.ciktilar.map((c) => ({ ...c, tur: "Beceri" }));
    const s = guncel(t);
    expect(s.bulgular.some((b) => b.duzey === "hata" && /Yetkinlik/u.test(b.aciklama))).toBe(false);
    expect(s.bulgular.some((b) => b.duzey === "uyari" && /Yetkinlik/u.test(b.aciklama))).toBe(true);
  });

  it("hafta konusu kısa, 13 hafta ve tek SKA uyarıdır, hata değildir", () => {
    const t = ornekTaslak();
    t.haftalar = t.haftalar.slice(0, 13);
    const h = t.haftalar[0];
    if (h) h.konu.tr = "Giriş.";
    t.ska = [4];
    const s = guncel(t);
    for (const kural of ["Ders akışı", "K7"]) {
      expect(s.bulgular.filter((b) => b.kural === kural && b.duzey === "hata")).toEqual([]);
      expect(s.bulgular.some((b) => b.kural === kural && b.duzey === "uyari")).toBe(true);
    }
  });

  it("15 haftalık ders sayfa ve taslak denetiminde aynı sonucu verir; 13 hafta ikisinde de uyarı", () => {
    const t = ornekTaslak();
    const sayfa = (n: number) =>
      bolognaDenetle({
        programCiktilari: [],
        tyycIsaret: 1,
        matris: { dersler: [] },
        dersler: [{ kod: "X101", haftalar: n } as BolognaOkunanDers],
      } as unknown as BolognaVerisi).filter((b) => b.kural === "haftalar");
    const taslak = (n: number) => {
      t.haftalar = Array.from({ length: n }, (_, i) => ({
        ...(ornekTaslak().haftalar[i % 14] as (typeof t.haftalar)[number]),
        hafta: i + 1,
      }));
      return guncel(t).bulgular.filter((b) => b.kural === "Ders akışı" && /hafta var/u.test(b.aciklama));
    };
    expect(sayfa(15)).toEqual([]);
    expect(taslak(15)).toEqual([]);
    expect(sayfa(13).map((b) => b.duzey)).toEqual(["uyari"]);
    expect(taslak(13).map((b) => b.duzey)).toEqual(["uyari"]);
    expect(sayfa(17).map((b) => b.duzey)).toEqual(["uyari"]);
    expect(taslak(17).map((b) => b.duzey)).toEqual(["uyari"]);
  });

  it("kurum katsayısı ±%10 toleransla denetlenir; 30 iken 6 AKTS ve 150 saat bulgu verir", () => {
    // 6 × 30 = 180; ±%10 → 162-198. 150 dışarıda, 170 içeride.
    const t = ornekTaslak();
    t.akts = 6;
    t.isyuku = [{ ad: "Ders süresi", sayi: 1, sure: 150 }];
    const k8 = (s: ReturnType<typeof guncel>) =>
      s.bulgular.filter((b) => b.kural === "K8" && /Toplam/u.test(b.aciklama));
    const s = guncel(t, { kurumBoleni: 30 });
    expect(s.hedefAraligi).toEqual([162, 198]);
    // Konsey 9 denetimi: kurum kuralı hata değil uyarıdır (madde: "katsayı 30 iken ... uyarı üretmeli"); saat
    // kurum değerinin dışında kaldığı için "geçti"yi yine engeller.
    expect(k8(s).map((b) => [b.duzey, b.kuralTuru, b.engel])).toEqual([["uyari", "kurum", true]]);
    t.isyuku = [{ ad: "Ders süresi", sayi: 1, sure: 170 }];
    expect(k8(guncel(t, { kurumBoleni: 30 }))).toEqual([]);
  });

  it("uyarıya inen biçim kuralları Akredit önerisi olarak etiketlenir", () => {
    const t = ornekTaslak();
    t.ciktilar = t.ciktilar.map((c) => ({ ...c, tur: "Beceri" }));
    t.ska = [3];
    const s = guncel(t).bulgular.filter((b) => /Yetkinlik|Sürdürülebilir/u.test(b.aciklama));
    expect(s.map((b) => [b.duzey, b.kuralTuru])).toEqual([
      ["uyari", "Akredit önerisi"],
      ["uyari", "Akredit önerisi"],
    ]);
  });

  it("eşikler tek yerde durur", () => {
    expect(BOLOGNA_ESIKLERI.hafta).toEqual([14, 16]);
    expect(BOLOGNA_ESIKLERI.aktsSaat).toEqual([25, 30]);
    expect(BOLOGNA_ESIKLERI.kurumToleransi).toBe(0.1);
  });

  it("her hata düzeyindeki bulgunun türü resmî; resmî olmayan hata uyarıya iner ve engel olur", () => {
    // Resmî belgesi bağlanmış kural henüz yok (ilke 6); bu yüzden bozuk girdilerde hiç hata beklenmez, ama
    // ölçüt "sıfır hata" diye değil "hata ise resmî" diye yazılır: resmî kural eklendiğinde de geçerli kalır.
    const t = ornekTaslak();
    t.ska = [0, 99];
    t.degerlendirme = [{ ad: "Ara sınav", sayi: 1, katki: 40 }];
    t.ciktilar = t.ciktilar.slice(0, 3).map((c) => ({ ...c, tr: "Sıralamayı anlamak." }));
    const girdiler = [
      guncel({}),
      guncel(t),
      guncel(t, { kurumBoleni: 30 }),
      guncel({ ...ornekTaslak(), akts: 6, isyuku: [{ ad: "Ders süresi", sayi: 1, sure: 150 }] }),
    ];
    const hepsi = girdiler.flatMap((s) => s.bulgular);
    expect(hepsi.filter((b) => b.duzey === "hata" && b.kuralTuru !== "resmî")).toEqual([]);
    // Engel kaybolmaz: boş taslak, tutmayan katkı toplamı ve geçersiz SKA numarası "geçti"yi engeller.
    expect(guncel({}).bulgular.some((b) => b.kural === "Temel" && engelMi(b))).toBe(true);
    const s = guncel(t).bulgular;
    expect(s.some((b) => b.kural === "Değerlendirme" && engelMi(b))).toBe(true);
    expect(s.some((b) => b.kural === "K7" && engelMi(b))).toBe(true);
    // Dayanaksız biçim kuralları engel değildir.
    expect(s.filter((b) => /Yetkinlik/u.test(b.aciklama)).some(engelMi)).toBe(false);
    // Resmî hata olduğu gibi kalır.
    const resmi = { duzey: "hata", kural: "X", aciklama: "x", kuralTuru: "resmî" } as const;
    expect(turuneGoreDuzey(resmi)).toBe(resmi);
  });

  it("sayfa denetiminde de hata yalnız resmî olabilir (turuneGoreDuzey)", () => {
    const sayfa = bolognaDenetle({
      programCiktilari: [],
      tyycIsaret: 1,
      matris: { dersler: [] },
      dersler: [
        {
          kod: "X101",
          akts: 5,
          isyuku: [{ ad: "Ders", toplam: 40 }],
          degerlendirme: [{ ad: "Final", katki: 60 }],
          ciktilar: [],
        } as unknown as BolognaOkunanDers,
      ],
    } as unknown as BolognaVerisi).map(turuneGoreDuzey);
    expect(sayfa.some((b) => b.kural === "akts-isyuku" && engelMi(b))).toBe(true);
    expect(sayfa.filter((b) => b.duzey === "hata" && b.kuralTuru !== "resmî")).toEqual([]);
  });

  it("kesirli saat toplamında taslak ve sayfa denetimi aynı kurum sınırını kullanır", () => {
    // 5 AKTS × 25 = 125; ±%10 → 112,5-137,5, tam sayıya yuvarlanınca 113-137. 112,5 saat ikisinde de dışarıda,
    // 113 ve 137 içeride, 137,5 dışarıda.
    expect(kurumAraligi(5, 25)).toEqual([113, 137]);
    expect(kurumOranAraligi(5, 25)).toEqual([113 / 5, 137 / 5]);
    for (const [saat, icinde] of [
      [112.5, false],
      [113, true],
      [137, true],
      [137.5, false],
    ] as const) {
      expect(kurumAraligindaMi(saat, 5, 25)).toBe(icinde);
      const t = ornekTaslak();
      t.akts = 5;
      t.isyuku = [{ ad: "Ders süresi", sayi: 1, sure: saat }];
      const taslakK8 = guncel(t, { kurumBoleni: 25 }).bulgular.some(
        (b) => b.kural === "K8" && /Toplam/u.test(b.aciklama),
      );
      const [alt, ust] = kurumOranAraligi(5, 25);
      const sayfaK8 = bolognaDenetle(
        {
          programCiktilari: [],
          tyycIsaret: 1,
          matris: { dersler: [] },
          dersler: [{ kod: "X101", akts: 5, isyuku: [{ ad: "Ders", toplam: saat }] } as unknown as BolognaOkunanDers],
        } as unknown as BolognaVerisi,
        { aktsSaat: [alt, ust] },
      ).some((b) => b.kural === "akts-isyuku");
      expect(taslakK8).toBe(!icinde);
      expect(sayfaK8).toBe(!icinde);
    }
  });
});
