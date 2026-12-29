// Konsey 3 madde 3: ck_pc_hesapla öğrenci alanında tek sözcüklü adı, ayıraçlı ad-soyadı ve 6 haneli numarayı
// reddeder; takma adı kabul eder. Adlar ve numaralar uydurmadır.
import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";

const calistir = (ogrenci: string) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === "ck_pc_hesapla");
  if (!a) throw new Error("ck_pc_hesapla");
  return aracCalistir(
    a,
    {
      dersKodu: "ORN101",
      donem: "2026-2027 Güz",
      ciktilar: [{ kod: "CK1" }],
      araclar: [
        { id: "F", agirlik: 100, sorular: [{ no: "1", tamPuan: 100, eslemeler: [{ ciktiKod: "CK1", agirlik: 1 }] }] },
      ],
      puanlar: [{ ogrenci, aracId: "F", soruNo: "1", puan: 70 }],
      matris: { CK1: { P1: 3 } },
    },
    { simdi: () => new Date("2026-12-30T10:00:00Z") },
  );
};

describe("ck_pc_hesapla öğrenci alanı yalnız takma ad alır", () => {
  for (const g of ["Zeynep", "zeynep.kaya", "Kaya_Zeynep", "ZEYNEP-kaya", "123456", "B2600011"]) {
    it(`reddedilir: ${g}`, async () => {
      const r = await calistir(g);
      expect(r.hata).toBe(true);
    });
  }
  for (const g of ["o12", "ogr3", "12345", "A-7"]) {
    it(`kabul edilir: ${g}`, async () => {
      const r = await calistir(g);
      expect(r.hata).toBe(false);
    });
  }
});
