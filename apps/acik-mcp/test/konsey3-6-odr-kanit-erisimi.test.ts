// Konsey 3 madde 6: ÖDR iskeleti yalnız bölümde adı geçen ölçütün kanıtını veriyordu. Alt ölçütler
// (EPDAD 1.1.1), MÜDEK 4.1/4.2/5.5 ve 3.Cx program çıktıları iskelette hiç görünmüyordu; EPDAD'ın
// belgedeki örnek kanıtları (ornekKanitlar) sayfası atıldığı için kaynaksız kalıyordu.

import { KANIT_LISTESI, ODR_SABLONLARI } from "@akredit/cerceveler";
import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";

const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: () => new Date("2026-12-30T10:00:00Z") });
};

type Madde = { ad?: string; metin: string; durum?: string; kaynakSayfa: { belge: string; sayfa: number } | null };
type Olcut = { kod: string; gerekenKanitlar: (Madde | string)[] };
type AltBaslik = { kod: string; ilgiliOlcutler: Olcut[] };
type Bolum = { kod: string; ilgiliOlcutler: Olcut[]; altBasliklar: AltBaslik[] };
type Iskelet = { sonuc: { bolumler: Bolum[] }; kaynak: { ad: string; sayfaAraligi?: string }[] };

const iskelet = (cerceve: string) => calistir("oz_degerlendirme_iskeleti", { cerceve }).veri as Iskelet;
const hepsi = (v: Iskelet) =>
  v.sonuc.bolumler.flatMap((b) => [...b.ilgiliOlcutler, ...b.altBasliklar.flatMap((a) => a.ilgiliOlcutler)]);

describe("ÖDR iskeletinde kanıt erişimi", () => {
  it("KANIT_LISTESI'ndeki her madde ilgili şablonun en az bir bölümünden erişilebilir", () => {
    const sablonlu = new Set(ODR_SABLONLARI.map((s) => s.cerceveKod));
    const maddeler = KANIT_LISTESI.filter((m) => sablonlu.has(m.cerceveKod));
    expect(maddeler.length).toBeGreaterThan(0);
    const onbellek = new Map<string, Olcut[]>();
    for (const m of maddeler) {
      const olcutler = onbellek.get(m.cerceveKod) ?? hepsi(iskelet(m.cerceveKod));
      onbellek.set(m.cerceveKod, olcutler);
      const bulundu = olcutler.some(
        (o) => o.kod === m.olcutKod && o.gerekenKanitlar.some((k) => typeof k !== "string" && k.ad === m.ad),
      );
      expect(bulundu, `${m.cerceveKod} ${m.olcutKod} ${m.ad}`).toBe(true);
    }
  });

  it("EPDAD 1.1.1 iskelette belgedeki örnek kanıtlarla ve sayfasıyla döner", () => {
    const v = iskelet("epdad-ogretmen");
    const o = hepsi(v).find((x) => x.kod === "1.1.1");
    expect(o).toBeDefined();
    const k = (o?.gerekenKanitlar ?? []) as Madde[];
    expect(k.length).toBeGreaterThan(0);
    for (const m of k) {
      expect(typeof m).toBe("object");
      expect(m.durum).toBe("resmi");
      expect(m.kaynakSayfa?.sayfa).toBeGreaterThan(0);
    }
    // 1.1.1, ES 1 bölümünün altındadır.
    expect(v.sonuc.bolumler.find((b) => b.kod === "1")?.ilgiliOlcutler.some((x) => x.kod === "1.1.1")).toBe(true);
  });

  it("olcut_getir EPDAD 1.1.1 için örnek kanıtları kaynak sayfasıyla verir", () => {
    const g = calistir("olcut_getir", { kod: "1.1.1", cerceve: "epdad-ogretmen" }).veri as {
      sonuc: { kanitListesi?: Madde[] };
    };
    const k = g.sonuc.kanitListesi ?? [];
    expect(k.length).toBeGreaterThan(0);
    for (const m of k) expect(m.kaynakSayfa?.sayfa).toBeGreaterThan(0);
  });

  it("MÜDEK 3.Cx program çıktıları 3.1 alt başlığının altında listelenir", () => {
    const v = iskelet("mudek-lisans");
    const b3 = v.sonuc.bolumler.find((b) => b.kod === "3");
    const a31 = b3?.altBasliklar.find((a) => a.kod === "3.1");
    const kodlar = a31?.ilgiliOlcutler.map((o) => o.kod) ?? [];
    for (let i = 1; i <= 11; i++) expect(kodlar).toContain(`3.C${i}`);
    expect(b3?.ilgiliOlcutler.some((o) => o.kod.startsWith("3.C"))).toBe(false);
  });
});
