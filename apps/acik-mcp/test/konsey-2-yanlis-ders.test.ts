// Konsey 2026-12 madde 2: yanlış derse yazmayı önle. Kod ve dönem tam eşleşmeyle aranır; kısa ya da yalnız yıl
// olan değer ve geri okunmamış ders kodu "doğrulanamadı" sayılır. Proliz dışı OBS'de otomatik kayıt yoktur.
import { beforeEach, describe, expect, it } from "vitest";
import { obsKarsilastir } from "../src/bologna.ts";
import { prolizMetniMi } from "../src/genel-ayristir.ts";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
import { pesinOnayBelleginiSifirla } from "../src/pesin-onay.ts";

beforeEach(() => pesinOnayBelleginiSifirla());

const SIMDI = new Date("2026-12-27T09:00:00Z");
const b = { simdi: () => SIMDI };
const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  const r = aracCalistir(a, girdi, b);
  expect(r.hata, JSON.stringify(r.veri).slice(0, 300)).toBe(false);
  // biome-ignore lint/suspicious/noExplicitAny: test erişimi
  return r.veri as any;
};
const belirtecAl = () =>
  calistir("akredit_basla", { kullaniciMesaji: "akredit ders paketlerimi hepsini yap ve kaydet" }).sonuc.pesinOnay
    .belirtec as string;

const beklenen = [{ alan: "Dersin Amacı (Türkçe)", deger: "Bu ders kurgu ölçmeyi tanıtır." }];

describe("obsKarsilastir: tam eşleşme", () => {
  it("kenar menüde BIL1012 geçen sayfada BIL101 doğrulanmış sayılmaz", () => {
    const metin = "<nav>BIL1012 Başka Ders</nav><main>Bu ders kurgu ölçmeyi tanıtır.</main>";
    const s = obsKarsilastir({ dersKodu: "BIL101", beklenen, geriOkunan: { metin } });
    expect(s.dur).toBe(true);
    expect(s.kodDogrulama).not.toBe("dogrulandi");
  });

  it("geri okunan ders kodu verilmediyse sayfada geçse de doğrulanamadı", () => {
    const metin = "<h1>BIL101 Kurgu</h1><p>Bu ders kurgu ölçmeyi tanıtır.</p>";
    const s = obsKarsilastir({ dersKodu: "BIL101", beklenen, geriOkunan: { metin } });
    expect(s.kodDogrulama).toBe("dogrulanamadi");
    expect(s.dur).toBe(true);
    const t = obsKarsilastir({ dersKodu: "BIL101", beklenen, geriOkunan: { metin, dersKodu: "BIL101" } });
    expect(t.kodDogrulama).toBe("dogrulandi");
    expect(t.dur).toBe(false);
  });

  it("4 karakterden kısa kod doğrulanamadı", () => {
    const metin = "<h1>AB1 Kurgu</h1><p>Bu ders kurgu ölçmeyi tanıtır.</p>";
    const s = obsKarsilastir({ dersKodu: "AB1", beklenen, geriOkunan: { metin, dersKodu: "AB1" } });
    expect(s.kodDogrulama).toBe("dogrulanamadi");
    expect(s.dur).toBe(true);
  });

  it("'2025' dönemi tek başına geçerse doğrulanamadı; tam dönem kelime sınırıyla aranır", () => {
    const metin = "<h1>BIL101 Kurgu</h1><p>2025 Bu ders kurgu ölçmeyi tanıtır.</p>";
    const g = { metin, dersKodu: "BIL101" };
    const s = obsKarsilastir({ dersKodu: "BIL101", donem: "2025", beklenen, geriOkunan: g });
    expect(s.donemDogrulama).toBe("dogrulanamadi");
    expect(s.dur).toBe(true);
    // "2025-2026 güz" sayfada "2025-2026 güzel" içinde geçer ama kelime sınırı yoktur.
    const t = obsKarsilastir({
      dersKodu: "BIL101",
      donem: "2025-2026 Güz",
      beklenen,
      geriOkunan: { metin: `${metin} 2025-2026 Güzel`, dersKodu: "BIL101" },
    });
    expect(t.donemDogrulama).not.toBe("dogrulandi");
    const u = obsKarsilastir({
      dersKodu: "BIL101",
      donem: "2025-2026 Güz",
      beklenen,
      geriOkunan: { metin: `${metin} 2025-2026 Güz`, dersKodu: "BIL101" },
    });
    expect(u.donemDogrulama).toBe("dogrulandi");
    expect(u.dur).toBe(false);
  });
});

describe("obsAilesi ve kopya metni", () => {
  const HTML = `<html><body><table>
    <tr><td>Dersin Amacı</td><td>${"Bu dersin amacı öğrencilere temel kavramları kazandırmaktır. ".repeat(3)}</td></tr>
    <tr><td>Dersin İçeriği</td><td>İçerik metni burada yazılıdır ve haftalık konuları kapsar.</td></tr>
  </table></body></html>`;
  const amac = { tr: "Kurgu biliminin temel kavramlarını tanıtmak ve uygulamalı örneklerle pekiştirmek." };

  it("genel sayfanın ayrıştırma sonucu obsAilesi: genel taşır", () => {
    const v = calistir("bologna_ayristir", { html: HTML, dersIpucu: { kod: "KRG101" } });
    expect(v.sonuc.bicim).toBe("genel");
    expect(v.sonuc.obsAilesi).toBe("genel");
  });

  it("genel OBS'de kopya metni sekme yönergesi ve otomatik kayıt vermez, peşin onay olsa da", () => {
    const r = calistir("bologna_kopya_metni", {
      ders: { kod: "KRG101", ad: "Kurgu" },
      alanlar: { amac },
      obsAilesi: "genel",
      pesinOnay: belirtecAl(),
    });
    expect(r.sonuc.pesinOnayKaydi).toBeUndefined();
    expect(r.sonuc.metin).not.toContain("Ders Bilgileri >");
    expect(r.sonuc.bolumler[0].sekme).toBeUndefined();
    expect(r.sonrakiAdim).not.toMatch(/Kaydet'e basın|OBS'ye yaz ve kaydet/u);
    expect(r.sonrakiAdim).toMatch(/kopya/u);
  });

  it("obsAilesi verilmezse bilinmiyor sayılır ve otomatik kayıt yoktur; proliz verilirse peşin onay çalışır", () => {
    const bel = belirtecAl();
    const bilinmiyor = calistir("bologna_kopya_metni", { ders: { kod: "KRG101" }, alanlar: { amac }, pesinOnay: bel });
    expect(bilinmiyor.sonuc.pesinOnayKaydi).toBeUndefined();
    const proliz = calistir("bologna_kopya_metni", {
      ders: { kod: "KRG101" },
      alanlar: { amac },
      obsAilesi: "proliz",
      pesinOnay: bel,
    });
    expect(proliz.sonuc.pesinOnayKaydi).toBeDefined();
    expect(proliz.sonuc.metin).toContain("Ders Bilgileri >");
  });
});

describe("Proliz tanıma ve açık sekme teyidi", () => {
  it("sekmesi boşluğa çevrilmiş Proliz metni ve tam yazılmış başlıklar tanınır", () => {
    expect(prolizMetniMi("Yarıyıl    Kodu    Adı\n1  KRG101  Kurgu")).toBe(true);
    expect(prolizMetniMi("Semester Code Name")).toBe(true);
    expect(prolizMetniMi("Program Çıktısına Katkısı")).toBe(true);
    expect(prolizMetniMi("Sürdürülebilir Kalkınma Amaçları")).toBe(true);
    expect(prolizMetniMi("Dersin Amacı\nBu ders kurgu ölçmeyi tanıtır.")).toBe(false);
  });

  it("açık OBS sekmesi doğrudan kullanılmaz: alan adı ve başlıkla numaralı teyit istenir", () => {
    const akis = JSON.stringify(calistir("akredit_basla", { odak: "1", tarayici: true }));
    expect(akis).not.toContain("doğrudan d) adımına geç");
    expect(akis).toMatch(/alan adını ve sayfa başlığını/u);
  });
});
