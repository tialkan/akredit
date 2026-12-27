// Konsey 9: Bologna kuralları türlerine ayrılır, eşikler tek dosyada durur.
import { describe, expect, it } from "vitest";
import type { BolognaOkunanDers, BolognaVerisi } from "../src/index.ts";
import { BOLOGNA_ESIKLERI, bolognaDenetle, taslakDenetle } from "../src/index.ts";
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
    expect(k8(s).map((b) => [b.duzey, b.kuralTuru])).toEqual([["hata", "kurum"]]);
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
});
