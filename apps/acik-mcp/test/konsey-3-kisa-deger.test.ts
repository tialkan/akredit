// Konsey 3 madde 1: kısa ya da yalnız rakam olan beklenen değer sayfanın başka bir yerinde geçiyor diye
// eşleşmiş sayılmaz; alan etiketinin hemen yanında aranır, yanında yoksa "dogrulanamadi" olur.
import { describe, expect, it } from "vitest";
import { obsKarsilastir } from "../src/bologna.ts";

const kontrol = (metin: string, deger: string, alan: string) =>
  obsKarsilastir({ dersKodu: "BIL101", beklenen: [{ alan, deger }], geriOkunan: { metin, dersKodu: "BIL101" } });

describe("obsKarsilastir kısa değer", () => {
  it("AKTS 5 beklenip sayfada AKTS 6 ve 'Hafta 5' varsa eşleşmez", () => {
    const html = kontrol("<td>BIL101</td><td>AKTS</td><td>6</td><p>Hafta 5</p>", "5", "AKTS");
    expect(html.alanlar[0]?.durum).not.toBe("eslesti");
    expect(html.eslesen).toBe(0);
    const duz = kontrol("BIL101\nAKTS: 6\nHafta 5 konu", "5", "AKTS");
    expect(duz.alanlar[0]?.durum).not.toBe("eslesti");
  });
  it("etiketin yanında değer varsa eşleşir", () => {
    expect(kontrol("<td>BIL101</td><td>AKTS</td><td>5</td><p>Hafta 5</p>", "5", "AKTS").alanlar[0]?.durum).toBe(
      "eslesti",
    );
    expect(kontrol("BIL101\nAKTS: 5\nHafta 3", "5", "AKTS").alanlar[0]?.durum).toBe("eslesti");
  });
  it("değer sayfada hiç yoksa farklı, yalnız başka yerde varsa doğrulanamadı", () => {
    expect(kontrol("<td>BIL101</td><td>AKTS</td><td>6</td>", "5", "AKTS").alanlar[0]?.durum).toBe("farkli");
    const a = kontrol("<td>BIL101</td><td>AKTS</td><td>6</td><p>Hafta 5</p>", "5", "AKTS");
    expect(a.alanlar[0]?.durum).toBe("dogrulanamadi");
    expect(a.dogrulanamayan).toBe(1);
  });
  it("yalnız rakamdan oluşan uzun değer de etiket yanında aranır", () => {
    const a = kontrol(
      "<td>BIL101</td><td>Toplam İş Yükü</td><td>150</td><p>Kod 1250</p><p>120</p>",
      "120",
      "Toplam İş Yükü",
    );
    expect(a.alanlar[0]?.durum).toBe("dogrulanamadi");
  });
});
