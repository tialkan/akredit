import { describe, expect, it } from "vitest";
import { beyanSorunlari } from "../src/program-pc.ts";

const beyan = (pcDegerleri: Record<string, number>, kanit: string) => ({
  dersKodu: "ORN101",
  donem: "2025-2026 Güz",
  ogrenciSayisi: 30,
  pcDegerleri,
  kanit,
});

describe("beyan kanıt denetimi sözcük sınırı ve konuma bakar (konsey3 2)", () => {
  it("PÇ1 kodu PÇ10 içinde, 85 değeri PÇ2'nin yanında: sorun bildirilir", () => {
    const s = beyanSorunlari(beyan({ PÇ1: 85 }, "PÇ10 30 öğrenci; PÇ2: 85"));
    expect(s).toContain("PÇ1 kodu");
    expect(s).toContain("PÇ1 değeri (85)");
  });

  it("kod doğru ama değer başka kodun yanında: değer sorunu bildirilir", () => {
    const s = beyanSorunlari(beyan({ PÇ1: 85, PÇ2: 70 }, "30 öğrenci; PÇ1: 70; PÇ2: 85"));
    expect(s).toEqual(["PÇ1 değeri (85)", "PÇ2 değeri (70)"]);
  });

  it("değer başka satırdaysa kabul edilmez", () => {
    expect(beyanSorunlari(beyan({ PÇ1: 85 }, "30 öğrenci PÇ1\n85"))).toEqual(["PÇ1 değeri (85)"]);
  });

  it("kodun ardında araya söz girse de aynı satırdaki değer kabul edilir", () => {
    expect(beyanSorunlari(beyan({ PÇ1: 72.5, PÇ10: 60 }, "öğrenci 30\nPÇ1 sağlanma düzeyi %72,5\nPÇ10 = 60"))).toEqual(
      [],
    );
  });

  it("beyanda adı geçmeyen PÇ kodu da sınırdır: PÇ3'ün değeri PÇ1'inki sayılmaz", () => {
    expect(beyanSorunlari(beyan({ PÇ1: 85 }, "30 öğrenci; PÇ1: 40, PÇ3: 85"))).toEqual(["PÇ1 değeri (85)"]);
  });

  it("koddan sonraki ilk sayıya bakılır, öğrenci sayısı PÇ değeri yerine geçmez", () => {
    const kanit = "PÇ1 değerlendirmesine 30 öğrenci katıldı, düzey 40";
    expect(beyanSorunlari(beyan({ PÇ1: 30 }, kanit))).toEqual(["PÇ1 değeri (30)"]);
    expect(beyanSorunlari(beyan({ PÇ1: 40 }, kanit))).toEqual([]);
    // İlk sayı 40'tır; ardındaki 85 PÇ1 değeri sayılmaz.
    expect(beyanSorunlari(beyan({ PÇ1: 85 }, "30 öğrenci; PÇ1 düzeyi 40, hedef 85"))).toEqual(["PÇ1 değeri (85)"]);
  });
});
