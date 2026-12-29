// Konsey 2 madde 10: obs_karsilastir normalleştirme açıkları. HTML varlıkları çözülür, beklenen değerdeki
// <...> silinmez, kısa değerler boş sayılmaz, parça kelime sınırlı tam eşleşmeyle aranır.
import { describe, expect, it } from "vitest";
import { obsKarsilastir } from "../src/bologna.ts";

const kontrol = (metin: string, deger: string, alan = "Alan") =>
  obsKarsilastir({ dersKodu: "BIL101", beklenen: [{ alan, deger }], geriOkunan: { metin, dersKodu: "BIL101" } })
    .alanlar[0];

describe("obsKarsilastir normalleştirme", () => {
  it("&amp; ve sayısal varlıklar çözülür", () => {
    expect(kontrol("<p>BIL101 Ölçme &amp; Değerlendirme</p>", "Ölçme & Değerlendirme")?.durum).toBe("eslesti");
    expect(kontrol("<p>BIL101 Ölçme &#38; Değerlendirme</p>", "Ölçme & Değerlendirme")?.durum).toBe("eslesti");
  });
  it("beklenen değerdeki <...> silinmez", () => {
    // Sayfada "x w" var ama "<y ve z>" yok: eşleşmemeli.
    expect(kontrol("<p>BIL101 x w</p>", "x <y ve z> w")?.durum).toBe("farkli");
    expect(kontrol("<p>BIL101 x &lt;y ve z&gt; w</p>", "x <y ve z> w")?.durum).toBe("eslesti");
    expect(kontrol("BIL101 x <y ve z> w", "x <y ve z> w")?.durum).toBe("eslesti");
  });
  it("AKTS 5 beklenip sayfada 6 varsa farklı, boş değil", () => {
    const a = kontrol("<td>BIL101</td><td>AKTS</td><td>6</td>", "5", "AKTS");
    expect(a?.durum).toBe("farkli");
    expect(kontrol("<td>BIL101</td><td>AKTS</td><td>5</td>", "5", "AKTS")?.durum).toBe("eslesti");
  });
  it("'14 4' beklenip sayfada '14 42' varsa farklı", () => {
    expect(kontrol("<p>BIL101 hafta 14 42 saat</p>", "14 4")?.durum).toBe("farkli");
    expect(kontrol("<p>BIL101 hafta 14 4 saat</p>", "14 4")?.durum).toBe("eslesti");
  });
  it("etiket özniteliğindeki değer sayfada geçmiş sayılmaz", () => {
    // colspan="5" özniteliktir, hücre değeri 6: AKTS 5 doğrulanmış sayılmamalı.
    expect(kontrol('<td>BIL101</td><td colspan="5">6</td>', "5", "AKTS")?.durum).toBe("farkli");
    // class="p" özniteliktir, görünen metinde "p" yok.
    expect(kontrol('<td class="p">BIL101</td>', "p")?.durum).toBe("farkli");
    // <...> içeren beklenen değerde de öznitelik eşleşmesi sayılmaz.
    expect(kontrol('<td title="a <b> c">BIL101</td>', "a <b> c")?.durum).toBe("farkli");
  });
  it("HTML'de etiket adı kısa değerle eşleşmez, düz metinde <...> korunur", () => {
    // "td" ve "p" etiket adıdır, görünen metinde yoktur.
    expect(kontrol("<td>BIL101</td>", "td")?.durum).toBe("farkli");
    expect(kontrol("<p>BIL101</p>", "p")?.durum).toBe("farkli");
    // HTML'de varlıkla yazılmış <b> metni görünen metindir.
    expect(kontrol("<p>BIL101 a &lt;b&gt; c</p>", "a <b> c")?.durum).toBe("eslesti");
    // Düz metin geri okumada <b> metni etiket sayılmaz.
    expect(kontrol("BIL101 a <b> c", "a <b> c")?.durum).toBe("eslesti");
  });
  it("yalnız boşluk olan değer boş sayılır", () => {
    expect(kontrol("<p>BIL101</p>", "  \n ")?.durum).toBe("bos");
  });
});
