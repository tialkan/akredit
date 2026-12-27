// Konsey 2026-12 madde 17: olgunluk_duzeyleri sabit tutarlılık sorusu döner; program_pc_hesapla hedefin ya da
// oran hedefinin altında kalan her PÇ için iyileştirme kaydı şablonu üretir. Bulgu hesaptan dolu gelir; karar,
// eylem ve sonraki dönem ölçümü EKSİK gelir (eylemi araç önermez). Örnek veriler uydurmadır.

import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";

const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: () => new Date("2026-12-28T10:00:00Z") });
};

describe("olgunluk_duzeyleri tutarlılık sorusu", () => {
  it("sabit soru döner", () => {
    const s = calistir("olgunluk_duzeyleri", { kod: "B.1.2" }).veri.sonuc as { tutarlilikSorusu?: string };
    expect(s.tutarlilikSorusu).toBe("Düzey 4 beyan ediyorsanız izleme ya da iyileştirme kanıtınız hangisi?");
  });
});

type Sablon = {
  pcKod: string;
  bulgu: { turler: string[]; deger: number | null; hedef?: number };
  karar: { ad: string; tarih: string };
  eylem: string;
  sonrakiDonemOlcumu: string;
  oncekiDonem?: { donem: string; deger: number; fark: number; dayanak: string };
};

const beyan = (dersKodu: string, p1: number, p2: number) => ({
  beyan: {
    dersKodu,
    donem: "2025-2026 Güz",
    ogrenciSayisi: 30,
    pcDegerleri: { P1: p1, P2: p2 },
    kanit: `${dersKodu} 30 öğrenci P1 ${p1} P2 ${p2}`,
  },
});

describe("program_pc_hesapla iyileştirme kaydı şablonu", () => {
  const girdi = (ek: object = {}) => ({
    agirlik: "esit",
    hedef: 65,
    dersler: [beyan("ORN101", 60, 40), beyan("ORN202", 80, 60)],
    ...ek,
  });

  it("hedef altı PÇ için şablon; karar ve eylem EKSİK", () => {
    const r = calistir("program_pc_hesapla", girdi());
    expect(r.hata).toBe(false);
    const s = r.veri.sonuc as { iyilestirmeKayitlari: Sablon[] };
    // P1 = (60+80)/2 = 70 ≥ 65; P2 = (40+60)/2 = 50 < 65 → yalnız P2.
    expect(s.iyilestirmeKayitlari.map((k) => k.pcKod)).toEqual(["P2"]);
    const k = s.iyilestirmeKayitlari[0] as Sablon;
    expect(k.bulgu.deger).toBe(50);
    expect(k.bulgu.hedef).toBe(65);
    expect(k.bulgu.turler).toContain("hedef_alti");
    expect(k.karar).toEqual({ ad: "EKSİK", tarih: "EKSİK" });
    expect(k.eylem).toBe("EKSİK");
    expect(k.sonrakiDonemOlcumu).toBe("EKSİK");
    // Model metni yok: şablonda serbest öneri alanı bulunmaz.
    expect(Object.keys(k).sort()).toEqual(["bulgu", "eylem", "karar", "pcKod", "sonrakiDonemOlcumu"]);
  });

  it("hedef verilmezse şablon boş", () => {
    const s = calistir("program_pc_hesapla", girdi({ hedef: undefined })).veri.sonuc as {
      iyilestirmeKayitlari: Sablon[];
    };
    expect(s.iyilestirmeKayitlari).toEqual([]);
  });

  it("önceki dönem verilirse fark gösterilir", () => {
    const r = calistir(
      "program_pc_hesapla",
      girdi({ oncekiDonem: { donem: "2024-2025 Güz", pcDegerleri: { P2: 42.5 } } }),
    );
    expect(r.hata).toBe(false);
    const k = (r.veri.sonuc as { iyilestirmeKayitlari: Sablon[] }).iyilestirmeKayitlari[0] as Sablon;
    // Elle: 50 - 42,5 = 7,5.
    expect(k.oncekiDonem).toEqual({ donem: "2024-2025 Güz", deger: 42.5, fark: 7.5, dayanak: "beyan" });
  });
});
