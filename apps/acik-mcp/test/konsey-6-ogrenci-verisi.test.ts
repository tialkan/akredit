// Konsey 2026-12 madde 6: öğrenci verisi. Sunucunun reddi veri sohbet sağlayıcısına ulaştıktan sonra çalışır; bu
// yüzden uyarı araçtan önce verilir ve tarayıcı içi hesaplayıcı ilk seçenektir. Bologna araçlarında öğrenci listesine
// benzeyen blok (6 ve daha çok ad-soyad + not/numara satırı) okunmadan atılır ve bildirilir. Bütün adlar uydurmadır.
import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
import { KISISEL_VERI_GITTI_NOTU, kisiselVeriTurleri, ogrenciListesiAyikla } from "../src/kisisel-veri.ts";
import { OGRENCI_VERISI_UYARISI } from "../src/not-tablosu.ts";
import { odakBaslangici } from "../src/promptlar.ts";

const b = { simdi: () => new Date("2026-12-27T09:00:00Z") };
const arac = (ad: string) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return a;
};

const LISTE = [
  "Zeynep Kaya;70;80",
  "Mert Demir;55;60",
  "Elif Yıldız;90;85",
  "Kaya Ayşe;40;65",
  "DEMİR MERT;75;70",
  "Burak Şahin;62;58",
];

describe("tek uyarı sabiti", () => {
  it("uyarı tarayıcı içi hesaplayıcının adresini taşır", () => {
    expect(OGRENCI_VERISI_UYARISI).toContain("https://akredit.org/deneyin#ck");
  });

  it("akış 3 ilk adımda uyarıyı verir; araç açıklaması aynı sabiti içerir", () => {
    const akis = odakBaslangici("3").akis ?? "";
    const ilkAdim = akis.split("\n").find((s) => s.startsWith("1."));
    expect(ilkAdim).toContain(OGRENCI_VERISI_UYARISI);
    expect(arac("not_tablosu_ayristir").aciklama).toContain(OGRENCI_VERISI_UYARISI);
  });
});

describe("red iletisi verinin zaten gittiğini söyler", () => {
  it("not tablosunda ad sütunu görülünce", () => {
    const r = aracCalistir(
      arac("not_tablosu_ayristir"),
      { tablo: "Ad\tSoyad\tVize\nZeynep\tKaya\t70\nMert\tDemir\t55" },
      b,
    );
    expect(r.hata).toBe(true);
    expect(r.veri.hata).toContain(KISISEL_VERI_GITTI_NOTU);
  });

  it("not içinde sohbeti silmeyi önerir", () => {
    expect(KISISEL_VERI_GITTI_NOTU).toMatch(/zaten gitti/u);
    expect(KISISEL_VERI_GITTI_NOTU).toMatch(/sohbeti silmeyi/u);
  });
});

describe("Bologna: öğrenci listesi bloğu atılır", () => {
  it("6 satırlık ad + not bloğu atılır, öbür satırlar kalır", () => {
    const metin = ["Dersin Amacı: Kurgu ölçmeyi tanıtmak.", ...LISTE, "Haftalık Konular: Giriş."].join("\n");
    const s = ogrenciListesiAyikla(metin);
    expect(s.atilanSatir).toBe(6);
    expect(s.metin).not.toContain("Zeynep Kaya");
    expect(s.metin).toContain("Dersin Amacı");
    expect(s.metin).toContain("Haftalık Konular");
  });

  it("5 satır atılmaz (eşik: 5'ten çok)", () => {
    const s = ogrenciListesiAyikla(LISTE.slice(0, 5).join("\n"));
    expect(s.atilanSatir).toBe(0);
  });

  it("HTML tablosundaki öğrenci satırları atılır", () => {
    const html = `<p>Dersin Amacı</p><table>${LISTE.map((r) => `<tr><td>${r.split(";").join("</td><td>")}</td></tr>`).join("")}</table>`;
    const s = ogrenciListesiAyikla(html);
    expect(s.atilanSatir).toBe(6);
    expect(s.metin).not.toContain("Zeynep");
    expect(s.metin).toContain("Dersin Amacı");
  });

  it("iş yükü, değerlendirme ve ders listesi tabloları atılmaz", () => {
    const isYuku = [
      "Ders Saati;14;3;42",
      "Ara Sınav;1;10;10",
      "Final Sınavı;1;15;15",
      "Kısa Sınav;2;5;10",
      "Proje Ödevi;1;20;20",
      "Sınıf Dışı Çalışma;14;2;28",
      "Toplam İş Yükü;;;125",
    ].join("\n");
    expect(ogrenciListesiAyikla(isYuku).atilanSatir).toBe(0);
    const dersler = Array.from(
      { length: 7 },
      (_, i) => `BIL10${i}\tKurgu ${i}\tProf. Dr. Zeynep Kaya\t3\t0\t3\t5`,
    ).join("\n");
    expect(ogrenciListesiAyikla(dersler).atilanSatir).toBe(0);
  });

  it("bologna_denetle girdisinde blok atılır ve bildirilir; tek öğretim elemanı adı geçer", () => {
    const r = aracCalistir(
      arac("bologna_denetle"),
      { ders: { kod: "KRG101", amac: `Kurgu ölçmeyi tanıtmak.\n${LISTE.join("\n")}`, notlar: "Sorumlu: Zeynep Kaya" } },
      b,
    );
    expect(r.hata, JSON.stringify(r.veri).slice(0, 300)).toBe(false);
    const v = r.veri as Record<string, unknown>;
    expect(JSON.stringify(v)).not.toContain("Elif Yıldız");
    expect(String(v.atilan)).toMatch(/6 satırlık blok/u);
    // Yalnız öğretim elemanı adı olan girdi atılmaz, reddedilmez.
    const t = aracCalistir(arac("bologna_denetle"), { ders: { kod: "KRG101", notlar: "Sorumlu: Zeynep Kaya" } }, b);
    expect(t.hata).toBe(false);
    expect((t.veri as Record<string, unknown>).atilan).toBeUndefined();
  });

  it("tek öğretim elemanı adı Bologna kapsamında kişisel veri sayılmaz", () => {
    expect(kisiselVeriTurleri({ ogretimElemani: "Kaya Zeynep" }, [], "ogrenci")).toEqual([]);
  });

  it("'Kaya Zeynep' ve 'DEMİR MERT' tam kapsamda yakalanır", () => {
    expect(kisiselVeriTurleri({ x: "Kaya Zeynep" }, [], "tam")).toContain("kişi adı");
    expect(kisiselVeriTurleri({ x: "DEMİR MERT" }, [], "tam")).toContain("kişi adı");
  });
});

// Konsey 6 denetimi: yanlış eşleşme geçerli girdiyi reddetmemeli; harf notlu listeler de atılmalı. Adlar uydurmadır.
describe("konsey 6 denetimi", () => {
  it("büyük harfli ders adı obs_ders_listesi'nde reddedilmez", () => {
    expect(kisiselVeriTurleri({ x: "DENİZ HUKUKU" }, [], "tam")).toEqual([]);
    expect(kisiselVeriTurleri({ x: "DENİZ KİRLİLİĞİ" }, [], "tam")).toEqual([]);
    expect(kisiselVeriTurleri({ x: "MEHMET AKİF ERSOY ÜNİVERSİTESİ" }, [], "tam")).toEqual([]);
    const r = aracCalistir(arac("obs_ders_listesi"), { dersler: [{ kod: "DEN201", ad: "DENİZ HUKUKU" }] }, b);
    expect(r.hata).not.toBe(true);
  });

  it("yalnız harf notu olan satırlar diziyi bölmez; karışık liste atılır", () => {
    const liste = [
      "1. Zeynep Kaya 70 80",
      "2. Mert Demir 60",
      "3. Elif Yıldız AA",
      "4. Ayşe Kara FF",
      "5. Burak Sarı BB",
      "6. Can Öz 50",
    ].join("\n");
    expect(ogrenciListesiAyikla(liste).atilanSatir).toBe(6);
  });

  it("bilinen sınır: ad listede yoksa blok atılmaz", () => {
    // Sezgi KVKK ad listesine dayanır; "Tuna" listede yok. Bu test sınırı belgeler, davranış değişirse güncellenir.
    const liste = Array.from({ length: 6 }, (_, i) => `Tuna Ilgaz;${50 + i}`).join("\n");
    expect(ogrenciListesiAyikla(liste).atilanSatir).toBe(0);
  });
});
