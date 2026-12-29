// Konsey 2 madde 5: ÖDR iskeleti, olcut_getir ile aynı resmî kanıt listesini (KANIT_LISTESI) vermeli.
// Önce ornekKanitlar'dan okuyordu; iki araç aynı ölçüt için farklı liste veriyordu.

import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";

const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: () => new Date("2026-12-29T10:00:00Z") });
};

type Olcut = { kod: string; gerekenKanitlar: unknown[] };
type Bolum = { ilgiliOlcutler: Olcut[]; altBasliklar: { ilgiliOlcutler: Olcut[] }[] };

describe("ÖDR iskeleti kanıt listesi", () => {
  it("mudek-lisans 3.2 için olcut_getir ile aynı listeyi verir", () => {
    const g = calistir("olcut_getir", { kod: "3.2", cerceve: "mudek-lisans" }).veri as {
      sonuc: { kanitListesi?: unknown[] };
    };
    const beklenen = g.sonuc.kanitListesi ?? [];
    expect(beklenen.length).toBeGreaterThan(0);

    const v = calistir("oz_degerlendirme_iskeleti", { cerceve: "mudek-lisans" }).veri as {
      sonuc: { bolumler: Bolum[] };
      kaynak: { ad: string }[];
    };
    const hepsi = v.sonuc.bolumler.flatMap((b) => [
      ...b.ilgiliOlcutler,
      ...b.altBasliklar.flatMap((a) => a.ilgiliOlcutler),
    ]);
    const o = hepsi.filter((x) => x.kod === "3.2");
    expect(o.length).toBeGreaterThan(0);
    for (const x of o) expect(x.gerekenKanitlar).toEqual(beklenen);
    // Kanıt maddelerinin belgesi kaynak listesinde de yer alır.
    const adlar = new Set(v.kaynak.map((k) => k.ad));
    for (const m of beklenen as { kaynakSayfa: { belge: string } | null }[])
      if (m.kaynakSayfa) expect(adlar.has(m.kaynakSayfa.belge), m.kaynakSayfa.belge).toBe(true);
  });
});
