// Konsey 2 madde 14: KVKK sezgisinin açıkları. Her biçim için regresyon testi. Bütün adlar ve numaralar uydurmadır.
import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
import { ogrenciListesiAyikla } from "../src/kisisel-veri.ts";

const b = { simdi: () => new Date("2026-12-29T09:00:00Z") };
const arac = (ad: string) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return a;
};

const ADLAR = ["Zeynep Kaya", "Mert Demir", "Elif Yıldız", "Ayşe Kara", "Burak Şahin", "Can Öz"];

describe("kaynak_dogrula metni denetimsiz göndermez", () => {
  it("künyede T.C. kimlik numarası olan istek dış kataloğa gitmeden reddedilir", async () => {
    let cagrildi = false;
    const f = (async () => {
      cagrildi = true;
      return new Response("{}", { status: 404 });
    }) as typeof fetch;
    // 10000000146: sağlama haneleri geçerli, uydurma T.C. kimlik numarası.
    const r = await aracCalistir(
      arac("kaynak_dogrula"),
      { kaynaklar: [{ baslik: "Ölçme 10000000146", yazar: "Kaya" }] },
      { ...b, fetch: f },
    );
    expect(r.hata).toBe(true);
    expect(r.veri.kod).toBe("kisisel_veri");
    expect(cagrildi).toBe(false);
  });
});

describe("öğrenci listesi sezgisi yeni biçimleri atar", () => {
  it("küçük harfli liste", () => {
    const s = ogrenciListesiAyikla(ADLAR.map((a, i) => `${a.toLocaleLowerCase("tr")};${50 + i}`).join("\n"));
    expect(s.atilanSatir).toBe(6);
    expect(s.metin).not.toContain("zeynep");
  });

  it("tırnaklı liste", () => {
    const s = ogrenciListesiAyikla(ADLAR.map((a, i) => `"${a}";"${50 + i}"`).join("\n"));
    expect(s.atilanSatir).toBe(6);
    expect(s.metin).not.toContain("Zeynep");
  });

  it("tek satırlı liste (virgülle)", () => {
    const s = ogrenciListesiAyikla(`Amaç: giriş. ${ADLAR.map((a, i) => `${a} ${50 + i}`).join(", ")}`);
    expect(s.atilanSatir).toBeGreaterThan(0);
    expect(s.metin).not.toContain("Zeynep");
  });

  it("tek satırlı liste (noktalı virgülle, sütunlu)", () => {
    const s = ogrenciListesiAyikla(ADLAR.map((a, i) => `${a};${50 + i};${60 + i}`).join(";"));
    expect(s.atilanSatir).toBeGreaterThan(0);
    expect(s.metin).not.toContain("Mert");
  });

  it("öğretim elemanı adlı tek satırlık metin atılmaz", () => {
    const m = "Sorumlu: Zeynep Kaya, Mert Demir; haftada 3 saat, 14 hafta.";
    expect(ogrenciListesiAyikla(m).atilanSatir).toBe(0);
  });
});

describe("not_tablosu numara biçimleri", () => {
  for (const [ad, n1, n2] of [
    ["6 haneli", "260001", "260002"],
    ["harf önekli", "B2600011", "B2600012"],
    ["harf önekli 6 haneli", "S260001", "S260002"],
  ]) {
    it(`${ad} numara sütunu reddedilir`, async () => {
      const r = await aracCalistir(
        arac("not_tablosu_ayristir"),
        { tablo: `Ödev ÇK1 /10\tSütun\n5\t${n1}\n6\t${n2}` },
        b,
      );
      expect(r.hata).toBe(true);
      expect(r.veri.kod).toBe("kisisel_veri");
      expect(JSON.stringify(r.veri)).not.toContain(n1);
    });
  }

  it("takma adlı ve puanlı tablo geçer", async () => {
    const r = await aracCalistir(
      arac("not_tablosu_ayristir"),
      { tablo: "Ödev ÇK1 /10\tVize ÇK2 /100\n5\t80\n6\t95.5" },
      b,
    );
    expect(r.hata).toBe(false);
  });
});

describe("'tam' kapsamda öğrenci listesi", () => {
  it("ck_pc_hesapla girdisinde küçük harfli ad listesi reddedilir", async () => {
    const r = await aracCalistir(
      arac("ck_pc_hesapla"),
      { notlar: ADLAR.map((a, i) => `${a.toLocaleLowerCase("tr")} ${50 + i}`).join("\n") },
      b,
    );
    expect(r.hata).toBe(true);
    expect(r.veri.kod).toBe("kisisel_veri");
    expect(JSON.stringify(r.veri)).not.toContain("zeynep");
  });
});

// Konsey2 14 denetimi: ilk düzeltmenin kaçırdığı biçimler (karışık harf, büyük harf, sekmeyle ayrılmış ad-soyad).
describe("öğrenci listesi sezgisi denetimde kaçan biçimleri atar", () => {
  const notlar = ["AA", "BA", "BB", "CB", "CC", "DC"];
  for (const [ad, satir] of [
    [
      "küçük harfli ad, büyük harfli harf notu",
      (a: string, i: number) => `${a.toLocaleLowerCase("tr")};${70 + i};${notlar[i]}`,
    ],
    [
      "yalnız soyadı büyük harfli",
      (a: string, i: number) => `${a.split(" ")[0]?.toLocaleLowerCase("tr")} ${a.split(" ")[1]};${70 + i}`,
    ],
    ["tümü büyük harfli", (a: string, i: number) => `${a.toLocaleUpperCase("tr")};${70 + i}`],
    ["sekmeyle ayrılmış ad ve soyad", (a: string, i: number) => `${a.replace(" ", "\t")}\t${70 + i}`],
    [
      "sıra numaralı, sekmeli ve büyük harfli",
      (a: string, i: number) => `${i + 1}\t${a.toLocaleUpperCase("tr").replace(" ", "\t")}\t${70 + i}`,
    ],
  ] as const) {
    it(ad, () => {
      const s = ogrenciListesiAyikla(ADLAR.map(satir).join("\n"));
      expect(s.atilanSatir).toBe(6);
      expect(s.metin.toLocaleLowerCase("tr")).not.toContain("zeynep");
    });
  }

  it("sekmeli ders listesi (öğretim elemanı, unvanlı) atılmaz", () => {
    const m = ADLAR.map((a, i) => `Doç. Dr.\t${a.replace(" ", "\t")}\t${3 + (i % 2)}`).join("\n");
    expect(ogrenciListesiAyikla(m).atilanSatir).toBe(0);
  });
});

describe("kaynak_dogrula 'ogrenci' kapsamında künyeyi yanlışlıkla reddetmez", () => {
  it("ISBN'li ve yazar adlı künye dış kataloğa gider", async () => {
    let cagrildi = false;
    const f = (async () => {
      cagrildi = true;
      return new Response("{}", { status: 404 });
    }) as typeof fetch;
    const r = await aracCalistir(
      arac("kaynak_dogrula"),
      {
        kaynaklar: [
          { baslik: "Eğitimde Ölçme ve Değerlendirme", yazar: "Zeynep Kaya", isbn: "9789750719387", yil: 2019 },
        ],
      },
      { ...b, fetch: f },
    );
    expect(r.veri.kod).not.toBe("kisisel_veri");
    expect(cagrildi).toBe(true);
  });
});
