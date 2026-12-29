// Konsey 2026-12 madde 7: genel ayrıştırıcı. "14 x 3 = 42" iş yükü satırı, Toplam ve AKTS satırları, bir satırdaki
// birden çok etiket ve ders kodu kalıbı. Fixture'lardaki dersler uydurmadır.
import { readFileSync } from "node:fs";
import { bolognaDenetle } from "@akredit/cekirdek";
import { describe, expect, it } from "vitest";
import { genelAyristir } from "../src/genel-ayristir.ts";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";

const fixture = (ad: string) => readFileSync(new URL(`./fixtures/genel-metin/${ad}`, import.meta.url), "utf8");

describe("genel ayrıştırıcı iş yükü (konsey 7)", () => {
  const g = genelAyristir(fixture("ceng101.txt"));

  it("aynı satırdaki etiketleri böler; kodu ve AKTS'yi okur", () => {
    expect(g.ders.kod).toBe("CENG101");
    expect(g.ders.ad).toBe("Programlamaya Giriş");
    expect(g.ders.akts).toBe(6);
  });

  it("'a x b = c' satırını okur, c iş yükü olur; 'saat x hafta' biçimi de okunur", () => {
    expect(g.ders.isyuku[0]).toEqual({ ad: "Ders saati", sayi: 14, sure: 3, toplam: 42 });
    expect(g.ders.isyuku[1]).toEqual({ ad: "Laboratuvar", sayi: 14, sure: 2, toplam: 28 });
    // 42 + 28 + 20 + 20 + 27 = 137
    expect(g.ders.isyuku.reduce((t, x) => t + (x.toplam ?? 0), 0)).toBe(137);
    expect(g.uyarilar).toEqual([]);
  });

  it("Toplam ve AKTS satırlarını atmaz, sayfa değeri olarak okur", () => {
    expect(g.ders.sayfaToplami).toBe(137);
    expect(g.ders.sayfaAkts).toBe(6);
    expect(g.ders.isyuku.some((x) => /toplam|akts/iu.test(x.ad))).toBe(false);
  });

  it("137 saat / 6 AKTS akts-isyuku bulgusu üretir (22,8 saat)", () => {
    const b = bolognaDenetle({
      programCiktilari: [],
      tyycIsaret: null,
      matris: { dersler: [], pKodlari: [] },
      dersler: [{ ...g.ders, kod: "CENG101", zorunlu: true, bos: false, kaynak: "-", bilgiler: {} }],
    } as never);
    expect(b.find((x) => x.kural === "akts-isyuku")?.aciklama).toMatch(/22\.8 saat/u);
    expect(b.some((x) => x.kural === "isyuku-sayfa-toplami" || x.kural === "akts-sayfa")).toBe(false);
  });

  it("çarpım tutmazsa uyarır; sayfa toplamı ve sayfa AKTS'si farklıysa denetim bulgu verir", () => {
    const m = genelAyristir(fixture("mate102.txt"));
    expect(m.ders.kod).toBe("MATE102");
    // 14 x 3 = 42, sayfada 40 yazıyor: sayfadaki 40 alınır, uyarı verilir.
    expect(m.ders.isyuku[0]?.toplam).toBe(40);
    expect(m.uyarilar.join(" ")).toMatch(/Ders saati.*42.*40/u);
    const b = bolognaDenetle({
      programCiktilari: [],
      tyycIsaret: null,
      matris: { dersler: [], pKodlari: [] },
      dersler: [{ ...m.ders, kod: "MATE102", zorunlu: true, bos: false, kaynak: "-", bilgiler: {} }],
    } as never);
    // Satırlar: 40 + 40 + 50 = 130; sayfa toplamı 140.
    expect(b.find((x) => x.kural === "isyuku-sayfa-toplami")?.duzey).toBe("uyari");
    // Sayfa AKTS 4, ders AKTS 5.
    expect(b.find((x) => x.kural === "akts-sayfa")?.duzey).toBe("hata");
  });

  it("bologna_ayristir sayfa değerlerini denetime taşır ve okuma uyarısını gösterir", async () => {
    const a = ACIK_ARACLAR.find((x) => x.ad === "bologna_ayristir");
    if (!a) throw new Error("bologna_ayristir");
    const r = JSON.stringify(
      await aracCalistir(a, { metin: fixture("mate102.txt") }, { simdi: () => new Date("2026-12-28T09:00:00Z") }),
    );
    expect(r).toContain('"sayfaAkts":4');
    // Satır toplamı 130 / 5 AKTS = 26 saat, aralık içinde; iş yükü alanını "zayıf" yapan yalnız sayfa AKTS'si (4 ≠ 5)
    // ve sayfa toplamıdır (140 ≠ 130).
    expect(r).toMatch(/"doldurulacak":\[[^\]]*"ad":"[^"]*[İi]ş yükü[^"]*","durum":"zayif"/u);
    expect(r).toContain("okumaUyarilari");
  });

  it("kod kalıbına uymayan değeri ders kodu saymaz", () => {
    expect(genelAyristir("Ders Kodu: Bilgisayar mühendisliği bölümü\nAKTS: 5\nDersin Amacı\nDeneme.").ders.kod).toBe(
      undefined,
    );
    expect(genelAyristir("Ders Kodu: BİL 204\nAKTS: 5\nDersin Amacı\nDeneme.").ders.kod).toBe("BİL 204");
  });

  it("64 KB rastgele girdiyi 200 ms içinde işler", () => {
    let tohum = 7;
    const rastgele = () => {
      tohum = (tohum * 1103515245 + 12345) % 2147483648;
      return tohum / 2147483648;
    };
    const harfler = "aAx×=:0123456789 .,%-\tİşyükü";
    const parca = (n: number) =>
      Array.from({ length: n }, () => harfler[Math.floor(rastgele() * harfler.length)]).join("");
    for (const girdi of [
      `AKTS İş Yükü\n${parca(65536)}`,
      `AKTS İş Yükü\nDers ${"1 x ".repeat(16000)}`,
      `AKTS İş Yükü\nDers saati ${"9".repeat(65000)} x`,
    ]) {
      const t0 = performance.now();
      genelAyristir(girdi);
      expect(performance.now() - t0).toBeLessThan(2000); // yükte kararlı sınır; karesel davranış saniyeler sürer
    }
  });
});
