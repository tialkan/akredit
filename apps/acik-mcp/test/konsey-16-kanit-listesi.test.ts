// Konsey 2026-12 madde 16: olcut_getir program ölçütünde resmî belgeden çıkarılmış kanıt kontrol listesini
// (belge, sayfa, özet) döner; ck_pc_hesapla ders dosyası listesini örnek kâğıt seçimine bağlar. Veriler uydurmadır.

import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";

const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: () => new Date("2026-12-28T10:00:00Z") });
};

type Madde = { ad: string; durum: string; metin: string; kaynakSayfa: { belge: string; sayfa: number } | null };
type K = { ad: string; sha256: string };

describe("olcut_getir kanıt kontrol listesi", () => {
  it("mudek-lisans 3.2 boş olmayan, belgeye bağlı liste döner", () => {
    const v = calistir("olcut_getir", { kod: "3.2", cerceve: "mudek-lisans" }).veri as {
      sonuc: { kanitListesi?: Madde[] };
      kaynak: K[];
    };
    const l = v.sonuc.kanitListesi ?? [];
    expect(l.length).toBeGreaterThan(0);
    const adlar = new Set(v.kaynak.map((k) => k.ad));
    for (const m of l) {
      expect(m.durum).toBe("resmi");
      expect(m.kaynakSayfa?.sayfa).toBeGreaterThan(0);
      expect(adlar.has(m.kaynakSayfa?.belge ?? ""), m.kaynakSayfa?.belge).toBe(true);
    }
  });

  it("listesi olmayan ölçütte alan gelmez", () => {
    const v = calistir("olcut_getir", { kod: "8.1", cerceve: "mudek-lisans" }).veri as { sonuc: object };
    expect("kanitListesi" in v.sonuc).toBe(false);
  });
});

describe("ck_pc_hesapla ders dosyası listesi", () => {
  const girdi = (n: number) => ({
    dersKodu: "ORN101",
    donem: "2025-2026 Güz",
    ciktilar: [{ kod: "Ö1" }],
    araclar: [
      { id: "f", agirlik: 100, sorular: [{ no: "1", tamPuan: 10, eslemeler: [{ ciktiKod: "Ö1", agirlik: 1 }] }] },
    ],
    puanlar: Array.from({ length: n }, (_, i) => ({ ogrenci: `o${i + 1}`, aracId: "f", soruNo: "1", puan: i + 1 })),
  });
  type D = { ad: string; durum: string; akreditte?: Record<string, string | null> | string };

  it("örnek kâğıtlar hesaptan gelir; belgede olmayan madde DOĞRULANMADI", () => {
    const s = calistir("ck_pc_hesapla", girdi(6)).veri.sonuc as { dersDosyasi: D[] };
    const kagit = s.dersDosyasi.find((d) => d.akreditte && typeof d.akreditte === "object");
    // Puanlar 1..6: en yüksek o6, ortanca (alt ortanca, sıra 3) o3, en düşük o1.
    expect(kagit?.akreditte).toEqual({ enYuksek: "o6", ortanca: "o3", enDusuk: "o1" });
    expect(kagit?.durum).toBe("dogrulanmadi");
    expect(s.dersDosyasi.some((d) => d.durum === "resmi")).toBe(true);
  });

  it("küçük grupta (n < 5) örnek kâğıt etiketleri verilmez", () => {
    const s = calistir("ck_pc_hesapla", girdi(3)).veri.sonuc as { dersDosyasi: D[] };
    expect(JSON.stringify(s.dersDosyasi)).not.toContain('"o3"');
  });
});
