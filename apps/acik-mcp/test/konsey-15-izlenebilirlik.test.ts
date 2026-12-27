// Konsey 2026-12 madde 15: ölçüt yanıtlarında izlenebilirlik. (a) İskeletteki her sayfa numarası kaynak
// dizisindeki bir belgeye bağlanır, kaynak dizisinde 'sayfa: null' kalmaz. (b) Boş kanıt türü listesi
// 'kanıt gerekmiyor' diye okunmasın diye açıklamayla gelir. (c) Başlıksız ölçütün başlığı kod olarak kalmaz.

import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";

const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: () => new Date("2026-12-28T10:00:00Z") });
};

type K = { ad: string; sayfa?: number | null; sayfaAraligi?: string };
type Sayfa = { belge: string; sayfa: number };

describe("iskelet sayfaları belgeye bağlı", () => {
  for (const girdi of [{}, { bolum: "B" }, { cerceve: "mudek-lisans" }, { cerceve: "mudek-lisans", bolum: "3" }])
    it(JSON.stringify(girdi), () => {
      const v = calistir("oz_degerlendirme_iskeleti", girdi).veri as { sonuc: unknown; kaynak: K[] };
      expect(v.kaynak.some((k) => k.sayfa === null)).toBe(false);
      const adlar = new Set(v.kaynak.map((k) => k.ad));
      const sayfalar: Sayfa[] = [];
      const gez = (x: unknown): void => {
        if (Array.isArray(x)) x.forEach(gez);
        else if (x && typeof x === "object")
          for (const [a, d] of Object.entries(x)) {
            if (a === "kaynakSayfa") sayfalar.push(d as Sayfa);
            else gez(d);
          }
      };
      gez(v.sonuc);
      if (!("cerceve" in girdi)) expect(sayfalar.length).toBeGreaterThan(0);
      for (const s of sayfalar) {
        expect(typeof s).toBe("object");
        expect(adlar.has(s.belge), s.belge).toBe(true);
      }
    });

  it("YÖKAK iskeletinde alt ölçüt sayfaları Kılavuz 3.3'e bağlı, KİDR'ye değil", () => {
    const v = calistir("oz_degerlendirme_iskeleti", {}).veri as {
      sonuc: { bolumler: { altBasliklar: { tur: string; kaynakSayfa?: Sayfa }[] }[] };
      kaynak: K[];
    };
    const alt = v.sonuc.bolumler.flatMap((b) => b.altBasliklar).filter((a) => a.tur === "alt_olcut");
    for (const a of alt) expect(a.kaynakSayfa?.belge).toMatch(/Kılavuzu 3\.3/u);
    const kilavuz = v.kaynak.find((k) => /Kılavuzu 3\.3/u.test(k.ad));
    const sayilar = alt.map((a) => a.kaynakSayfa?.sayfa ?? 0);
    // Aralık, iskeletteki alt ölçüt sayfalarının en küçüğü ile en büyüğüdür.
    expect(kilavuz?.sayfaAraligi).toBe(`${Math.min(...sayilar)}-${Math.max(...sayilar)}`);
  });
});

describe("boş kanıt türü listesi", () => {
  it("olgunluk_duzeyleri: kanıt türü işlenmemişse açıklama var", () => {
    const s = calistir("olgunluk_duzeyleri", { kod: "B.1.2" }).veri.sonuc as Record<string, unknown>;
    const liste = s.kanitTurleri as unknown[] | undefined;
    if (!liste?.length) expect(String(s.kanitTurleriNotu)).toMatch(/henüz işlenmedi/u);
  });
});

describe("başlıksız ölçüt", () => {
  it("olcut_getir mudek-lisans 3.2 başlığı kod değil, baslikDurumu 'ic'", () => {
    const s = calistir("olcut_getir", { cerceve: "mudek-lisans", kod: "3.2" }).veri.sonuc as Record<string, unknown>;
    expect(s.baslik).not.toBe("3.2");
    expect(s.baslikDurumu).toBe("ic");
  });
});
