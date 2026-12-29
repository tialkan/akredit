// İkinci tur depo incelemesinde (2026-12-22) bulunan hataların testleri. Hata testleri düzeltmeden önce kırılıyordu;
// initialize testi, ölü "listChanged" ayarı kalkınca davranışın aynı kaldığını sınar.
// Örnekler: test/fixtures/proliz-metin (gerçek sayfa metni, KAYNAK.md) ve uydurma kod/ad/künyeler.
import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { describe, expect, it } from "vitest";
import { satirlariDegistir } from "../src/bologna.ts";
import {
  ACIK_ARACLAR,
  ACIK_ISTEMLER,
  acikMcpIsleyici,
  aracCalistir,
  aracCalistirAsenkron,
  kaynakDogrulaAraci,
  SUNUCU_TALIMATI,
} from "../src/index.ts";
import { pesinOnayBelirteciUret } from "../src/pesin-onay.ts";
import { ORTAK_KURALLAR } from "../src/promptlar.ts";

const oku = (ad: string) => readFileSync(new URL(`./fixtures/proliz-metin/${ad}`, import.meta.url), "utf8");
const DOLU = oku("dolu-ceng201.txt");
const BOS = oku("bos-paket.txt");
const b = { simdi: () => new Date("2026-12-22T10:00:00Z") };
const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  // biome-ignore lint/suspicious/noExplicitAny: test yardımcı erişimi
  return aracCalistir(a, girdi, b).veri as any;
};

describe("bologna_ayristir (Proliz düz metin)", () => {
  it("denetim şemasını aşan sayfada 'denetim hazır' denmez, bologna_denetle önerilir", () => {
    // Kaynak satırı 12 kez yinelenince ~740 karakter olur; denetim girdisinde künye en çok 600 karakterdir.
    const kunye = "Y. Daniel Liang. Introduction to Java Programming, 10E, 2014.";
    const uzun = DOLU.replace(kunye, `${kunye} `.repeat(12).trim());
    const v = calistir("bologna_ayristir", { metin: uzun });
    expect(v.sonuc.denetim).toBeUndefined();
    expect(v.sonrakiAdim).not.toMatch(/denetim alanı hazırdır/u);
    expect(v.sonrakiAdim).toMatch(/bologna_denetle'ye verin/u);
    // Olağan sayfada denetim döner ve "hazır" denir (davranış aynı).
    const olagan = calistir("bologna_ayristir", { metin: DOLU });
    expect(olagan.sonuc.denetim).toBeDefined();
    expect(olagan.sonrakiAdim).toMatch(/^Yanıttaki denetim alanı hazırdır/u);
  });

  it("öğrenme çıktısı kodu sayfadaki sıra numarasıdır: boş satır atlanınca kaymaz, katkı satırlarıyla aynı kalır", () => {
    // 2. çıktı "Veri yok": çıktılar Ö1, Ö3, Ö4 olmalı (eskiden Ö1, Ö2, Ö3 deniyordu; katkı matrisi Ö1-Ö4).
    const m = DOLU.replace("2\tOverload edilen metod ve operatorleri tanımlamak", "2\tVeri yok");
    const v = calistir("bologna_ayristir", { metin: m });
    const ciktilar = v.sonuc.bolognaDenetleGirdisi.ders.ciktilar as { kod: string; metin: string }[];
    expect(ciktilar.map((c) => c.kod)).toEqual(["Ö1", "Ö3", "Ö4"]);
    expect(ciktilar[1]?.metin).toBe("Objelerde kalıtımı kullanmak");
    expect(Object.keys(v.sonuc.katkiMatrisi)).toEqual(["Ö1", "Ö2", "Ö3", "Ö4"]);
  });

  it("boş paket sayılan ama haftaları dolu sayfada 'bütün alanlar boş' denmez", () => {
    const yari = BOS.replace("Ders Konuları\nVeri yok", "Ders Konuları\nHafta\tKonu\n1\tGiriş konusu\n2\tİkinci konu");
    const v = calistir("bologna_ayristir", { metin: yari, dersIpucu: { kod: "KRG101" } });
    expect(v.sonuc.bosPaket).toBe(true);
    expect(v.sonrakiAdim).not.toMatch(/bütün alanlar boş/u);
    expect(v.sonrakiAdim).toMatch(/öneriyle doldur/u);
    expect(v.sonrakiAdim).toMatch(/denetim\.teyitSorulacak/u);
  });

  it("listeden gelen değer yanıtta listedenAlinan ile belirtilir; sayfadaki değer önce gelir", () => {
    const v = calistir("bologna_ayristir", { metin: BOS, dersIpucu: { kod: "KRG101", akts: 5, tul: "2+1+0" } });
    expect(v.sonuc.listedenAlinan).toEqual(["Ders kodu", "AKTS", "T+U+L"]);
    // Dolu sayfada kod, AKTS ve T+U+L sayfadan okunur; ipucu kullanılmaz.
    const d = calistir("bologna_ayristir", { metin: DOLU, dersIpucu: { kod: "KRG101", akts: 5, tul: "2+1+0" } });
    expect(d.sonuc.bolognaDenetleGirdisi.ders).toMatchObject({ kod: "CENG201", akts: 6, tul: "3+2+0" });
    expect(d.sonuc.listedenAlinan).toBeUndefined();
  });
});

describe("bologna_ayristir (genel ayrıştırıcı): dersIpucu", () => {
  // Uydurma, kodsuz ders sayfası: amaç ve içerik etiketli tablo satırlarıyla.
  const HTML = `<html><body><table>
    <tr><td>Dersin Amacı</td><td>${"Bu dersin amacı öğrencilere temel kavramları kazandırmaktır. ".repeat(3)}</td></tr>
    <tr><td>Dersin İçeriği</td><td>İçerik metni burada yazılıdır ve haftalık konuları kapsar.</td></tr>
  </table></body></html>`;

  it("sayfada kod yoksa ders listesindeki kod kullanılır (eskiden yer tutucu 'DERS' yazılıyordu)", () => {
    const ipucusuz = calistir("bologna_ayristir", { html: HTML });
    expect(ipucusuz.sonuc.bolognaDenetleGirdisi.ders.kod).toBe("DERS");
    const v = calistir("bologna_ayristir", { html: HTML, dersIpucu: { kod: "KRG101", ad: "Kurgu Bilimi", akts: 5 } });
    expect(v.sonuc.bicim).toBe("genel");
    expect(v.sonuc.bolognaDenetleGirdisi.ders).toMatchObject({ kod: "KRG101", ad: "Kurgu Bilimi", akts: 5 });
    expect(v.sonuc.listedenAlinan).toEqual(["Ders kodu", "Ders adı", "AKTS"]);
  });

  it("obs_ders_listesi tarama adımı dersIpucu'yu vermeyi söyler", () => {
    const v = calistir("obs_ders_listesi", { dersler: [{ kod: "KRG101", ad: "Kurgu Bilimi" }] });
    expect(v.sonuc.tarayiciEylemPlani[1]).toMatch(/dersIpucu/u);
  });
});

describe("'Biçim denetiminden geçti' notu yalnız geçince", () => {
  const ders = { kod: "KRG101", ad: "Kurgu Bilimi", akts: 5, tul: "2+1+0" };
  // 10 kelimelik amaç K2'den (60-120 kelime) geçmez; SKA 4 ve 9 (2-4 amaç) geçer.
  const kisaAmac = { amac: { tr: "Bu ders kurgu bilimi konusunda temel bilgi ve beceri kazandırır." } };
  const ska = { ska: [4, 9] };

  it("bologna_kopya_metni: kalan eksik varken 'geçti' demez", () => {
    const eksik = calistir("bologna_kopya_metni", { ders, alanlar: kisaAmac });
    expect(eksik.sonuc.kalanEksikler.length).toBeGreaterThan(0);
    expect(eksik.sonuc.not).not.toMatch(/^Biçim denetiminden geçti/u);
    expect(eksik.sonuc.not).toMatch(/^Biçim denetiminden geçmeyen alanlar var/u);
    const temiz = calistir("bologna_kopya_metni", { ders, alanlar: ska });
    expect(temiz.sonuc.kalanEksikler).toEqual([]);
    // Konsey 19 (e): 'içerik teyidi: hoca' ifadesi numaralı teyit sorusuna dönüştü; beklenti bu yüzden değişti.
    expect(temiz.sonuc.not).toMatch(/^Biçim denetiminden geçti\. İçeriği hoca teyit eder: .*1\) Doğru/u);
  });

  it("bologna_toplu_ozet: eksik kalan ders varsa 'geçti' demez ve dersi adlandırır", () => {
    const v = calistir("bologna_toplu_ozet", {
      dersler: [
        { ders, alanlar: ska },
        { ders: { ...ders, kod: "KRG102" }, alanlar: kisaAmac },
      ],
    });
    expect(v.sonuc.not).not.toMatch(/^Biçim denetiminden geçti/u);
    expect(v.sonuc.not).toMatch(/geçmeyen alanı olan dersler var: KRG102;/u);
    const temiz = calistir("bologna_toplu_ozet", { dersler: [{ ders, alanlar: ska }] });
    // Konsey 19 (e): 'içerik teyidi: hoca' ifadesi numaralı teyit sorusuna dönüştü; beklenti bu yüzden değişti.
    expect(temiz.sonuc.not).toMatch(/^Biçim denetiminden geçti\. İçeriği hoca teyit eder: .*1\) Doğru/u);
  });
});

describe("kaynak_dogrula: makale aranırken kitap katalogları", () => {
  it("Google Books'a da sorulmaz (kayıt hep kitaptır, eşleşemez); neden yalnız Crossref'i anar", async () => {
    const cagrilar: string[] = [];
    const f = (async (adres: string | URL) => {
      cagrilar.push(String(adres));
      return new Response('{"message":{"items":[]}}', { status: 200 });
    }) as typeof fetch;
    const r = await aracCalistirAsenkron(
      kaynakDogrulaAraci as never,
      { kaynaklar: [{ baslik: "Kurgu ölçme yöntemleri üzerine", yazar: "Deneme", tur: "makale" }] },
      { ...b, fetch: f },
    );
    // biome-ignore lint/suspicious/noExplicitAny: test yardımcı erişimi
    const s = (r.veri as any).sonuc;
    expect(s.kaynaklar[0].durum).toBe("bulunamadi");
    expect(cagrilar.some((a) => a.includes("googleapis") || a.includes("openlibrary"))).toBe(false);
    expect(s.kaynaklar[0].neden).toMatch(/Crossref kataloğunda bulunamadı/u);
    expect(s.kaynaklar[0].neden).not.toMatch(/Open Library|Google Books|Türkçe kitapların/u);
  });
});

describe("talimat metinleri birbiriyle tutarlı", () => {
  it("T+U+L yoksa haftalık ders saatleri, teyit sorusunun parçasıdır (bologna_ayristir'ın sorduğu gibi)", () => {
    // Konsey 2026-12 madde 5: talimat 2 KB'a indi; bu ayrıntı tek kaynaktaki ortakKurallar'a taşındı.
    expect(ORTAK_KURALLAR).toMatch(/Hocaya yalnız iki yerde durulur:[^.]*T\+U\+L yoksa haftalık ders saatleri/u);
    const istem = ACIK_ISTEMLER.find((i) => i.ad === "bologna_doldur")?.metin({}) ?? "";
    expect(istem).toMatch(/3\. Teyit\.[^.]*T\+U\+L yoksa/u);
  });

  it("kaldırılan '4) Hepsini akıllıca doldur' kısayolunun izi kalmadı", () => {
    for (const i of ACIK_ISTEMLER) {
      const m = i.metin({});
      expect(m, i.ad).not.toMatch(/Akıllı doldurmada \(4\)|akıllı doldurma kısayolu/u);
    }
  });

  it("'geçti' sözü koşulsuz değildir: geçmeyen sonuç 'geçti' diye sunulmaz", () => {
    // Konsey 2026-12 madde 5: talimat 2 KB'a indi; bu ayrıntı tek kaynaktaki ortakKurallar'a taşındı.
    expect(ORTAK_KURALLAR).toMatch(/geçmeyen[^.]*'geçti' diye sunulmaz/u);
  });

  it("initialize araç ve istem yeteneklerini bildirir (SDK kayıtla ekler)", async () => {
    const isleyici = acikMcpIsleyici({ simdi: b.simdi, gunluk: () => {} });
    const tasima = new StreamableHTTPClientTransport(new URL("https://akredit.org/mcp"), {
      fetch: (u, i) => isleyici(new Request(u, i)),
    });
    const c = new Client({ name: "test", version: "1.0.0" });
    await c.connect(tasima);
    const y = c.getServerCapabilities();
    expect(y?.tools).toBeDefined();
    expect(y?.prompts).toBeDefined();
    expect((await c.listTools()).tools.length).toBe(ACIK_ARACLAR.length);
    await c.close();
  });
});

describe("şema hata iletileri Türkçe", () => {
  it("geçersiz girdide alan iletisi Türkçe döner", async () => {
    // SUNUCU_TALIMATI'nın içe aktarılması sunucu modülünü (z.config) yükler.
    expect(SUNUCU_TALIMATI.length).toBeGreaterThan(0);
    const a = ACIK_ARACLAR.find((x) => x.ad === "program_pc_hesapla");
    if (!a) throw new Error("program_pc_hesapla");
    const r = await aracCalistir(a, { agirlik: "yanlis", dersler: [] }, b);
    expect(r.hata).toBe(true);
    const alanlar = (r.veri as { alanlar: string[] }).alanlar.join(" ");
    expect(alanlar).toMatch(/Geçersiz seçenek|Çok küçük/u);
    expect(alanlar).not.toMatch(/Too |Invalid /u);
  });
});

describe('kodu bilinmeyen ders OBS\'ye yazılmaz ("DERS" yer tutucusu, review/1)', () => {
  const girdi = (kod: string, pesinOnay?: string) => ({
    ders: { kod, ad: "Kurgu Bilimine Giriş" },
    ingilizce: false,
    alanlar: {
      amac: { tr: "Bu ders kurgu biliminin temel kavramlarını, yöntemlerini ve uygulama alanlarını tanıtır." },
    },
    ...(pesinOnay ? { pesinOnay } : {}),
  });

  it("yazma paketi kodsuz döner; peşin onay olsa da yazma durdurulur", () => {
    // Konsey 2026-12 madde 1: peşin onay artık imzalı belirteçtir; geçerli belirteçle de kodsuz ders yazılmaz.
    const v = calistir("bologna_kopya_metni", girdi("DERS", pesinOnayBelirteciUret(b.simdi()).belirtec));
    expect(v.sonuc.kodBilinmiyor).toBe(true);
    expect(v.sonuc.obsKarsilastirGirdisi).not.toHaveProperty("dersKodu");
    expect(v.sonrakiAdim).toMatch(/^OBS'ye yazmayın: dersin kodu bilinmiyor/u);
  });

  it("kodu bilinen derste davranış aynı", () => {
    const v = calistir("bologna_kopya_metni", girdi("KRG101"));
    expect(v.sonuc.kodBilinmiyor).toBeUndefined();
    expect(v.sonuc.obsKarsilastirGirdisi.dersKodu).toBe("KRG101");
  });

  it("obs_karsilastir yer tutucu kodla her zaman durur", () => {
    const v = calistir("obs_karsilastir", {
      dersKodu: "DERS",
      beklenen: [{ alan: "Dersin Amacı", deger: "Bu ders kurgu biliminin temel kavramlarını tanıtır." }],
      geriOkunan: { metin: "Ders Bilgileri Dersin Amacı Bu ders kurgu biliminin temel kavramlarını tanıtır." },
    });
    expect(v.sonuc.dur).toBe(true);
  });

  it("toplu özette kodsuz iki ders çakışmaz ve yazılmaz", () => {
    const v = calistir("bologna_toplu_ozet", { dersler: [girdi("DERS"), girdi("DERS"), girdi("KRG101")] });
    expect(Object.keys(v.sonuc.paketler).sort()).toEqual(["KRG101", "kodsuz-1", "kodsuz-2"]);
    expect(v.sonrakiAdim).toMatch(/1\. dersin, 2\. dersin kodu bilinmiyor/u);
  });
});

describe("satirlariDegistir: eski düzenli ifadeyle eşdeğer ve doğrusal", () => {
  const eski = (h: string) => h.replace(/<tr\b[\s\S]*?<\/tr>/giu, (tr) => `[${tr.length}]`);
  it("rastgele girdide aynı sonuç", () => {
    const parcalar = ["<tr>", "</tr>", "<TR a=1>", "<trx>", "</TR>", "a", "İ", " ", "<td>x</td>", "<", "tr", "/"];
    let x = 11;
    const r = () => {
      x = (x * 1103515245 + 12345) % 2147483648;
      return x / 2147483648;
    };
    for (let i = 0; i < 3000; i++) {
      let h = "";
      for (let j = 0, n = Math.floor(r() * 30); j < n; j++) h += parcalar[Math.floor(r() * parcalar.length)];
      expect(
        satirlariDegistir(h, (tr) => `[${tr.length}]`),
        h,
      ).toBe(eski(h));
    }
  });
  it("400 bin karakter kapanmayan <tr 1 saniyenin altında", () => {
    const h = "<tr> x ".repeat(57_000);
    const bas = performance.now();
    satirlariDegistir(h, (tr) => tr);
    expect(performance.now() - bas).toBeLessThan(1000);
  });
});
