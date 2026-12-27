// Konsey 25: vaat yetenekle eşit. OBS'ye yazma yalnız Proliz tabanlı OBS'de sınandı; site bunu açıkça yazar.
// Kurum demosunun askı notu ilk ekranda değil, /kurum-demosu ve /yol-haritasi sayfalarındadır.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SSS } from "./icerik.ts";
import { sssVerisi } from "./yapisal.ts";

const oku = (yol: string) => readFileSync(new URL(yol, import.meta.url), "utf8");
const OBS_NOTU = "Proliz tabanlı OBS'de sınandı; diğer sistemlerde kopyala-yapıştır metni üretilir.";

describe("ana sayfa", () => {
  const k = oku("../app/(site)/page.tsx");

  it("OBS desteğinin sınırını yazar", () => {
    expect(k).toContain(OBS_NOTU);
  });

  it("ilk ekranda ve kurulum adımlarından önce askı notu yok", () => {
    const ilkEkran = k.slice(k.indexOf("export default function AnaSayfa"), k.indexOf('id="kurulum"'));
    expect(ilkEkran.length).toBeGreaterThan(0);
    expect(ilkEkran).not.toMatch(/askıda|DEMO_NOTU/u);
  });

  it("Chrome eklentisi gerekli değil, önerilir diye yazılır", () => {
    expect(k).not.toContain("(gerekli)");
    expect(k).not.toContain("Bu adım gerekli");
    expect(k).toContain("tam otomatik için önerilir");
  });
});

describe("SSS", () => {
  it("OBS sorusu sayfada ve yapısal veride aynı metinle yer alır", () => {
    const x = SSS.find((s) => s.cevap.includes(OBS_NOTU));
    expect(x).toBeDefined();
    expect(JSON.stringify(sssVerisi(SSS))).toContain(OBS_NOTU);
  });
});

describe("askı notu", () => {
  it("kurum demosu ve yol haritası sayfalarında durur", () => {
    expect(oku("../app/(site)/kurum-demosu/page.tsx")).toContain("Askıda");
    expect(oku("../app/(site)/yol-haritasi/page.tsx")).toContain("Askıdakiler");
  });
});
