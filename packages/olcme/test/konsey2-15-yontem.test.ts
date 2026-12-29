// Konsey2 15: PÇ değeri ile eşiği geçen oran aynı öğrenci kümesinden hesaplanır (olcme-1.4.0).
import { describe, expect, it } from "vitest";
import { dersiOlc, HESAP_SURUMU } from "../src/index.ts";
import { ornekMatris, ornekVeri } from "./ornek.ts";

describe("PÇ değeri ve oranı aynı öğrenci kümesinden", () => {
  it("hesap sürümü artırıldı", () => {
    expect(HESAP_SURUMU).toBe("olcme-1.4.0");
  });

  it("o5'in ölçülmediği ÇK, PÇ değerini başka kümeden kaydırmaz", () => {
    // Örnek veride F.S3 (ÇK1) çıkarılır: o5 yalnız F'ye girdi, ÇK1'de ölçülmez.
    const v = ornekVeri();
    const f = v.araclar.find((a) => a.id === "F");
    if (!f) throw new Error("F yok");
    f.sorular = f.sorular.filter((q) => q.no !== "S3");
    v.puanlar = v.puanlar.filter((p) => !(p.aracId === "F" && p.soruNo === "S3"));
    const s = dersiOlc(v, { esik: 60, matris: ornekMatris });
    // ÇK1 (V.S1 tam 10 + V.S3·0,5 tam 20, payda 20): o1 100, o2 75, o3 50, o4 25, o5 ölçülmedi.
    // ÇK2 (V.S2 tam 10 + F.S1 tam 20, payda 30): o1 100, o2 22/30 = 73,333, o3 50, o4 12/30 = 40; o5 12/20 = 60.
    // PÇ1 = (ÇK1·5 + ÇK2·3)/8, öğrenci başına (o5 yalnız ÇK2): o1 100, o2 595/8 = 74,375, o3 50,
    //   o4 245/8 = 30,625, o5 60. Ortalama 315/5 = 63,0.
    // Eski yöntem ÇK ortalamalarından (62,5·5 + 64,667·3)/8 = 63,3125 verirdi; oran ise 5 öğrenciden.
    const pc1 = s.pcSaglanmasi.find((p) => p.pcKod === "PC1");
    expect(pc1?.deger).toBeCloseTo(63, 10);
    expect(pc1?.olculenOgrenciSayisi).toBe(5);
    // Eşik 60: o1, o2, o5 geçer → 3/5.
    expect(pc1?.esikGecenOrani).toBeCloseTo(0.6, 10);
  });
});
