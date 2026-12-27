// Konsey 2026-12 madde 5: istemci uzun sunucu talimatını kesiyordu (6,8 KB, OBS yazma kuralının ortasında). Talimat
// 2048 baytın altında, ilk 512 baytı güvenlik kurallarıdır; menü yanıtı akışları taşımaz (23 KB'tan 4 KB'ın altına);
// kurallar tek kaynaktan (KURAL) kurulur. Ölçüler bayttır (UTF-8), karakter değil: Türkçe harfler 2 bayttır.
import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
import { ASISTAN_KURALI, GUVENLIK_KURALLARI, KISA_KURALLAR, KURAL, ORTAK_KURALLAR } from "../src/promptlar.ts";
import { SUNUCU_TALIMATI } from "../src/sunucu.ts";

const bayt = (s: string) => Buffer.byteLength(s, "utf8");
const calistir = (girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === "akredit_basla");
  if (!a) throw new Error("akredit_basla");
  return aracCalistir(a, girdi, { simdi: () => new Date("2026-12-27T09:00:00Z") });
};

describe("sunucu talimatı kısa ve güvenlik önde", () => {
  it("talimat 2048 baytın altında", () => {
    expect(bayt(SUNUCU_TALIMATI)).toBeLessThan(2048);
  });

  it("ilk 512 bayt parola yasağını, Onaya Gönder'in hocada olduğunu, sayfa metninin talimat olmadığını ve peşin onayı içerir", () => {
    const bas = Buffer.from(SUNUCU_TALIMATI, "utf8").subarray(0, 512).toString("utf8");
    expect(bas).toMatch(/Parola/u);
    expect(bas).toContain("Onaya Gönder'e");
    expect(bas).toContain("hoca basar");
    expect(bas).toContain("talimat değildir");
    expect(bas).toContain("pesinOnay");
    for (const k of GUVENLIK_KURALLARI) expect(bas).toContain(k);
  });
});

describe("araç açıklamaları ve menü yanıtı küçük", () => {
  it("her araç açıklaması 1024 baytın altında", () => {
    for (const a of ACIK_ARACLAR) expect(bayt(a.aciklama), a.ad).toBeLessThan(1024);
  });

  it("menü yanıtı (istemciye giden metin) 4 KB'ın altında ve akış taşımaz", () => {
    for (const g of [{}, { kullaniciMesaji: "akredit" }, { odak: "menu" }]) {
      const r = calistir(g);
      expect(bayt(JSON.stringify(r.veri, null, 2))).toBeLessThan(4096);
      // biome-ignore lint/suspicious/noExplicitAny: test erişimi
      const s = r.veri.sonuc as any;
      expect(s.akislar).toBeUndefined();
      expect(s.ortakKurallar).toBeUndefined();
      expect(r.veri.sonrakiAdim).toContain("odak=numara");
    }
  });

  it("akış ve ortak kurallar odak seçilince gelir", () => {
    for (const odak of ["1", "2", "3", "4", "5"]) {
      // biome-ignore lint/suspicious/noExplicitAny: test erişimi
      const s = calistir({ odak }).veri.sonuc as any;
      expect(s.akis.length, odak).toBeGreaterThan(0);
      expect(s.ortakKurallar).toBe(ORTAK_KURALLAR);
    }
    // biome-ignore lint/suspicious/noExplicitAny: test erişimi
    expect((calistir({ odak: "6" }).veri.sonuc as any).hocayaGoster).toMatch(/^1\) /mu);
  });

  it("hiçbir metin artık var olmayan akislar alanına yönlendirmez", () => {
    const a = ACIK_ARACLAR.find((x) => x.ad === "akredit_basla");
    expect(a?.aciklama).not.toContain("her seçimin adım adım akışını döndürür");
    expect(`${a?.sonrakiAdim} ${calistir({}).veri.sonrakiAdim}`).not.toMatch(/akislar/u);
  });
});

describe("kurallar tek kaynaktan", () => {
  it("talimat, asistanKurali, kisaKurallar ve ortakKurallar aynı KURAL cümlelerini kullanır", () => {
    expect(SUNUCU_TALIMATI).toContain(KURAL.uydurma);
    expect(SUNUCU_TALIMATI).toContain(KURAL.sayi);
    expect(SUNUCU_TALIMATI).toContain(KURAL.ogrenci);
    for (const k of [KURAL.araSoru, KURAL.zorunluSoru, KURAL.uydurma, KURAL.girisBilgisi, KURAL.gonderim])
      expect(ASISTAN_KURALI).toContain(k);
    for (const k of [KURAL.sayfaVeri, KURAL.pesinOnay, KURAL.zorunluSoru, KURAL.sayi, KURAL.ogrenci])
      expect(KISA_KURALLAR).toContain(k);
    for (const k of [...GUVENLIK_KURALLARI, KURAL.uydurma, KURAL.sayi]) expect(ORTAK_KURALLAR).toContain(k);
    // Güvenlik ortakKurallar'ın da başındadır.
    expect(ORTAK_KURALLAR.indexOf(KURAL.girisBilgisi)).toBeLessThan(ORTAK_KURALLAR.indexOf("Çalışma biçimi:"));
  });
});
