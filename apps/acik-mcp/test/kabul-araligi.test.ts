import { describe, expect, it } from "vitest";
import { bolognaHesabi } from "../src/bologna.ts";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";

const SIMDI = () => new Date("2026-10-30T10:00:00Z");
const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: SIMDI });
};

// 5 AKTS x 30 (kurum değeri) = 150 saat; ±%10 tolerans 15 saat → kabul 135-165 (sınırlar dahil).
describe("kurum değeriyle kabul aralığı rehber, hesap ve denetimde aynı (konsey3 12)", () => {
  it("bologna_alan_rehberi 5 AKTS ve kurum 30 için 135-165 verir", () => {
    const r = calistir("bologna_alan_rehberi", { alan: "isyuku", akts: 5, tul: "3+0+0", hafta: 14, bolen: 30 });
    expect(r.hata).toBe(false);
    expect((r.veri.sonuc as { isyukuHesabi: { kabulAraligi: number[] } }).isyukuHesabi.kabulAraligi).toEqual([
      135, 165,
    ]);
  });

  it("bolognaHesabi aynı aralığı verir", () => {
    const h = bolognaHesabi(
      { akts: 5, bolen: 30 } as never,
      {
        isyuku: [{ ad: "Ders Süresi", sayi: 1, sure: 150 }],
      } as never,
    );
    expect((h as { isyuku: { hedefAraligi: number[] } }).isyuku.hedefAraligi).toEqual([135, 165]);
  });

  it("bologna_denetle 135 ve 165'i kabul eder, 134 ve 166'yı etmez", () => {
    const denetle = (toplam: number) => {
      const r = calistir("bologna_denetle", {
        kurumBoleni: 30,
        ders: {
          kod: "ORN101",
          akts: 5,
          kredi: 3,
          tul: "3+0+0",
          guncelleme: "01.09.2026",
          haftalar: 14,
          ciktilar: [{ kod: "Ö1", metin: "Temel kavramları açıklar." }],
          degerlendirme: [
            { ad: "Ara sınav", sayi: 1, katki: 40 },
            { ad: "Final", sayi: 1, katki: 60 },
          ],
          isyuku: [{ ad: "Ders", sayi: 1, sure: toplam, toplam }],
        },
      });
      expect(r.hata).toBe(false);
      return (r.veri.sonuc as { bulgular: { kural: string }[] }).bulgular.some((b) => b.kural === "akts-isyuku");
    };
    expect(denetle(135)).toBe(false);
    expect(denetle(165)).toBe(false);
    expect(denetle(134)).toBe(true);
    expect(denetle(166)).toBe(true);
  });

  it("rehber metni tam eşitlik demez, ±%10 toleransı söyler", () => {
    const r = calistir("bologna_alan_rehberi", { alan: "isyuku" });
    const metin = JSON.stringify(r.veri);
    expect(metin).not.toMatch(/tam eşitlik/u);
    expect(metin).toMatch(/%10/u);
  });
});
