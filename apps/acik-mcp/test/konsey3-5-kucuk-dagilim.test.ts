// Konsey 3 madde 5: ck_pc_hesapla yanıtında n<5 iken ÇK oranı, geçme oranı, harf dağılımı ve histogram
// gizlenir. Takma ad ve puan uydurmadır.
import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";

describe("ck_pc_hesapla küçük grupta dağılım alanlarını gizler", () => {
  it("tek öğrenci (puan 73): dört alan null", async () => {
    const a = ACIK_ARACLAR.find((x) => x.ad === "ck_pc_hesapla");
    if (!a) throw new Error("ck_pc_hesapla");
    const r = await aracCalistir(
      a,
      {
        dersKodu: "ORN101",
        donem: "2026-2027 Güz",
        ciktilar: [{ kod: "CK1" }],
        araclar: [
          { id: "F", agirlik: 100, sorular: [{ no: "1", tamPuan: 100, eslemeler: [{ ciktiKod: "CK1", agirlik: 1 }] }] },
        ],
        puanlar: [{ ogrenci: "ogr-01", aracId: "F", soruNo: "1", puan: 73 }],
      },
      { simdi: () => new Date("2026-12-30T10:00:00Z") },
    );
    expect(r.hata).toBe(false);
    type Sonuc = {
      ckBasarilari: { esikGecenOrani: unknown }[];
      notIstatistikleri: { gecmeOrani: unknown; harfDagilimi: unknown; histogram: unknown };
    };
    const sonuc = (r.veri as { sonuc: Sonuc }).sonuc;
    expect(sonuc.ckBasarilari[0]?.esikGecenOrani).toBeNull();
    expect(sonuc.notIstatistikleri.gecmeOrani).toBeNull();
    expect(sonuc.notIstatistikleri.harfDagilimi).toBeNull();
    expect(sonuc.notIstatistikleri.histogram).toBeNull();
  });
});
