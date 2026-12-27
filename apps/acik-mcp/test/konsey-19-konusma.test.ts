// Konsey 2026-12 madde 19: hocaya giden metinde araç adı geçmez; menü hocanın diliyle yazılır, kısaltmalar
// parantezde durur; engel_coz yanıtı hocaya giden ve asistana giden diye ikiye ayrılır.
import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
import { baslangic, odakBaslangici } from "../src/promptlar.ts";
import { ENGELLER, ISTEMCILER } from "../src/yardim.ts";

const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: () => new Date("2026-12-28T10:00:00Z") });
};
// biome-ignore lint/suspicious/noExplicitAny: test yardımcı
const sonuc = (r: ReturnType<typeof calistir>) => r.veri.sonuc as any;

/** snake_case araç ya da alan adı (ör. engel_coz, claude_chrome). */
const ARAC_ADI = /\b[a-z]+_[a-z_]+\b/u;
/** Parantez dışında kalan, iki ve daha çok büyük harfli kısaltma (ÇK, PÇ, YÖKAK...). */
const parantezDisiKisaltma = (s: string) => s.replace(/\([^)]*\)/gu, "").match(/\p{Lu}{2,}/gu) ?? [];

describe("konsey 19: konuşma metinleri", () => {
  it("menü satırlarında kısaltma yalnız parantez içinde geçer", () => {
    const menu = baslangic().hocayaGoster;
    for (const satir of menu.split("\n")) expect(parantezDisiKisaltma(satir), satir).toEqual([]);
    expect(menu).toContain("3) Sınav notlarımdan öğrenme çıktılarına ulaşma oranını hesapla (ÇK/PÇ)");
    for (const satir of odakBaslangici("6").hocayaGoster.split("\n"))
      expect(parantezDisiKisaltma(satir), satir).toEqual([]);
  });

  it("akredit_basla hocayaGoster metinlerinde araç adı yok", () => {
    expect(baslangic().hocayaGoster).not.toMatch(ARAC_ADI);
    for (const no of ["1", "2", "3", "4", "5", "6"]) expect(odakBaslangici(no).hocayaGoster).not.toMatch(ARAC_ADI);
  });

  it("engel_coz yanıtı hocayaGoster ve asistanYonergesi diye ayrılır; hocaya giden metinde araç adı yok", () => {
    for (const engel of ENGELLER)
      for (const istemci of [undefined, ...ISTEMCILER]) {
        const s = sonuc(calistir("engel_coz", istemci ? { engel, istemci } : { engel }));
        expect(s.hocayaGoster, engel).toBeDefined();
        expect(s.asistanYonergesi, engel).toBeDefined();
        expect(JSON.stringify(s.hocayaGoster), `${engel} ${istemci}`).not.toMatch(ARAC_ADI);
        expect(s.hocayaGoster.adimlar.length).toBeGreaterThan(0);
      }
    // Asistanın kendi toparlaması ve kopya yedeği asistana gider, hocaya değil.
    const c = sonuc(calistir("engel_coz", { engel: "sayfa_okunamiyor" }));
    expect(c.asistanYonergesi.onceKendinDene).toContain("bologna_ayristir");
    expect(c.asistanYonergesi.obsyeYazmaYedegi).toContain("bologna_kopya_metni");
  });
});
