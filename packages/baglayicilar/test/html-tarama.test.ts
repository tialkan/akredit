// Doğrusal HTML taraması: eski düzenli ifadelerle birebir eşdeğerlik ve başarım (inceleme 2026-12, review/4).
// Eski uygulama aşağıda değiştirilmeden durur; rastgele (tohumlu, tekrarlanabilir) girdilerde iki çıktı aynı olmalı.

import { describe, expect, it } from "vitest";
import { metin, tablolar } from "../src/bologna-proliz/ayristir.ts";

// ---- Eski uygulama (03a4f4e'deki ayristir.ts, CLI ile birebir) ----
const VARLIKLAR: Record<string, string> = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const ETIKET = /<(?:[^>"']|"[^"]*"|'[^']*')*>/g;
const BETIK = /<(script|style)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1>/gi;
const kodNoktasi = (n: number, ham: string): string =>
  Number.isInteger(n) && n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ham;
function eskiMetin(html: string): string {
  return html
    .replace(BETIK, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(ETIKET, " ")
    .replace(/&#(\d+);/g, (m, n: string) => kodNoktasi(Number(n), m))
    .replace(/&#x([0-9a-f]+);/gi, (m, n: string) => kodNoktasi(Number.parseInt(n, 16), m))
    .replace(/&([a-z]+);/gi, (m, a: string) => VARLIKLAR[a.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}
function eskiTablolar(html: string): string[][][] {
  const temiz = html.replace(BETIK, "");
  const sonuc: string[][][] = [];
  const re = /<table\b(?:[^>"']|"[^"]*"|'[^']*')*>((?:(?!<table\b)[\s\S])*?)<\/table>/gi;
  for (let m = re.exec(temiz); m; m = re.exec(temiz)) {
    const satirlar = [...(m[1] ?? "").matchAll(/<tr\b(?:[^>"']|"[^"]*"|'[^']*')*>([\s\S]*?)<\/tr>/gi)].map((r) =>
      [...(r[1] ?? "").matchAll(/<t[dh]\b(?:[^>"']|"[^"]*"|'[^']*')*>([\s\S]*?)<\/t[dh]>/gi)].map((c) =>
        eskiMetin(c[1] ?? ""),
      ),
    );
    if (satirlar.some((s) => s.length)) sonuc.push(satirlar);
  }
  return sonuc;
}

// ---- Tohumlu rastgele girdi ----
function uret(tohum: number) {
  let x = tohum >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 0x100000000;
  };
}
const PARCALAR = [
  "<",
  ">",
  '"',
  "'",
  "a",
  " ",
  "b",
  "İ",
  "ı",
  "\n",
  "<br/>",
  "<BR >",
  "&amp;",
  "&#99999999;",
  "&lt;",
  "<tr>",
  "</tr>",
  "<TR class=x>",
  "<trx>",
  "<td>",
  "</td>",
  '<td a=">">',
  "</TD>",
  "<th>",
  "</th>",
  "<thead>",
  "<table>",
  "</table>",
  "<TABLE id='a>b'>",
  "<tablex>",
  "<script>",
  "</script>",
  "<SCRIPT>",
  "</ScRiPt>",
  '<style x="\'">',
  "</style>",
  "<scripts>",
  "<b>",
  "</b>",
  "<p>",
  'x="',
  "'y",
  "Öğrenme Çıktıları",
];
function rastgeleHtml(r: () => number, uzunluk: number): string {
  let s = "";
  for (let i = 0; i < uzunluk; i++) s += PARCALAR[Math.floor(r() * PARCALAR.length)];
  return s;
}

describe("doğrusal HTML taraması: eski düzenli ifadelerle eşdeğer", () => {
  it("5.000 rastgele girdide metin() ve tablolar() birebir aynı", () => {
    const r = uret(20261223);
    for (let i = 0; i < 5000; i++) {
      const h = rastgeleHtml(r, 1 + Math.floor(r() * 60));
      expect(metin(h), h).toBe(eskiMetin(h));
      expect(tablolar(h), h).toEqual(eskiTablolar(h));
    }
  });

  it("tablo yapılı 3.000 girdide (rastgele bozulmuş) tablolar() birebir aynı ve çoğu tablo üretir", () => {
    const r = uret(7);
    const sec = <T>(x: readonly T[]) => x[Math.floor(r() * x.length)] as T;
    let dolu = 0;
    for (let i = 0; i < 3000; i++) {
      let h = sec(["", "<p>önce</p>", "<script>x<table></script>"]);
      const tabloSayisi = 1 + Math.floor(r() * 3);
      for (let t = 0; t < tabloSayisi; t++) {
        h += sec(["<table>", "<TABLE class='k'>", '<table a=">">']);
        for (let s2 = 0, n = Math.floor(r() * 4); s2 < n; s2++) {
          h += sec(["<tr>", "<TR>", "<tr id=1>"]);
          for (let c = 0, m = Math.floor(r() * 4); c < m; c++)
            h += `${sec(["<td>", "<th>", "<TD x='>'>"])}${sec(["1", "İçerik", "a &amp; b", "<b>k</b>", ""])}${sec(["</td>", "</th>", "</TD>", ""])}`;
          h += sec(["</tr>", "</TR>", ""]);
        }
        h += sec(["</table>", "</TABLE>", ""]);
      }
      // Rastgele bozma: bir parçayı sil ya da araya kapanmayan karakter koy.
      for (let k = 0, b = Math.floor(r() * 3); k < b; k++) {
        const yer = Math.floor(r() * (h.length + 1));
        h =
          r() < 0.5
            ? h.slice(0, yer) + sec(["<", '"', "'", ">", "<tr", "</td>"]) + h.slice(yer)
            : h.slice(0, yer) + h.slice(yer + 3);
      }
      const yeni = tablolar(h);
      if (yeni.length) dolu++;
      expect(yeni, h).toEqual(eskiTablolar(h));
      expect(metin(h), h).toBe(eskiMetin(h));
    }
    // Bu tohumla 1.461 girdi tablo üretir (kapsamın anlamlı olduğunu gösterir).
    expect(dolu).toBeGreaterThan(1000);
  });

  it("bilinen uç durumlar", () => {
    for (const h of [
      "a < b <b>c</b>",
      "<td>x</th>",
      '<a href="x>y">z</a>',
      "<table><tr><td>1</td></tr><table><tr><td>2</td></tr></table></table>",
      "<script>alert(1)</script>görünür",
      "<style>a{}</STYLE>İçerik",
      "<tr unclosed <td>a</td>",
      "'<b>' \"<i>\"",
    ]) {
      expect(metin(h), h).toBe(eskiMetin(h));
      expect(tablolar(h), h).toEqual(eskiTablolar(h));
    }
  });
});

describe("başarım: bozuk HTML'de doğrusal", () => {
  // Eskiden 40 bin karakterlik "a < b" 4,2 sn sürüyordu (review/4). Eşik bilerek geniş: CI yükünde kararlı kalsın,
  // karesel davranışa dönüşü (saniyeler) yine yakalasın.
  it.each([
    ["kapanmayan <", "a < b ".repeat(66_000)],
    ["kapanmayan <tr", "<table><tr>".concat("<tr> x ".repeat(50_000), "</table>")],
    ["kapanmayan tırnak", '<a "'.repeat(80_000)],
    ["kapanmayan <script", "<script> ".repeat(40_000)],
  ])("%s: 400 bin karakter 1 saniyenin altında", (_ad, html) => {
    const bas = performance.now();
    metin(html);
    tablolar(html);
    expect(performance.now() - bas).toBeLessThan(1000);
  });
});
