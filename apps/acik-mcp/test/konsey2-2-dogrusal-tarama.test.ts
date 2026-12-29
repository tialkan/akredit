// Konsey 2 madde 2: kapanmamış <tr>, yorum ve betik etiketleri tembel düzenli ifadeyle her açılışta metnin sonuna
// kadar taranıyordu (ikinci dereceden). 480 KB'lık tek girdi süreci saniyelerce kilitliyordu. Tarama doğrusal olmalı.
import { describe, expect, it } from "vitest";
import { gorunenMetin, ogrenciListesiAyikla } from "../src/kisisel-veri.ts";

const BOYUT = 480_000;
// Sınır 2 s: ikinci dereceden tarama bu boyutta 9-15 s sürüyordu; doğrusal tarama tek başına onlarca ms sürer.
// 200 ms sınırı tam doğrulamadaki paralel yük altında ara sıra aşılıyordu (konsey2 madde 11 notu).
const SINIR_MS = 2000;
const sure = (f: () => unknown) => {
  const t = performance.now();
  f();
  return performance.now() - t;
};

describe("kişisel veri taraması doğrusal", () => {
  it("kapanmamış <tr> 2 s altında biter", () => {
    const x = "<tr>".repeat(BOYUT / 4);
    expect(sure(() => ogrenciListesiAyikla(x))).toBeLessThan(SINIR_MS);
  });
  it("kapanmamış yorum 2 s altında biter", () => {
    const x = `<p>a</p>${"<!--".repeat(BOYUT / 4)}`;
    expect(sure(() => gorunenMetin(x))).toBeLessThan(SINIR_MS);
  });
  it("kapanmamış betik 2 s altında biter", () => {
    const x = `<p>a</p>${"<script>".repeat(BOYUT / 8)}`;
    expect(sure(() => gorunenMetin(x))).toBeLessThan(SINIR_MS);
  });
  it("davranış korunur", () => {
    expect(gorunenMetin("<p>a<!-- x -->b<SCRIPT>k</script >c<style>s</STYLE>d</p>").replace(/\s+/gu, "")).toBe("abcd");
    expect(gorunenMetin("<p>a<!-- x")).toBe(" a<!-- x");
    expect(gorunenMetin("<p>a<script>k")).toBe(" a k");
    expect(gorunenMetin("<p>a<template>t</template><style>q")).toBe(" a  q");
  });
});

describe("etiket atma eski desenle aynı", () => {
  it("rastgele girdilerde eski düzenli ifadeyle aynı sonucu verir", () => {
    // Eski davranış: üç replace zinciri. Küçük girdilerde ikinci dereceden maliyet sorun değildir.
    const eski = (x: string) =>
      x
        .replace(/<!--[\s\S]*?-->/gu, " ")
        .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1\s*>/giu, " ")
        .replace(/<[^>]{0,2000}>/gu, " ")
        .replace(/&nbsp;/gu, " ");
    const parcalar = [
      "<p>",
      "</p>",
      "<!--",
      "-->",
      "<script>",
      "</SCRIPT >",
      "<style",
      "</style>",
      "<",
      ">",
      "a",
      " ",
      "<b x='<'>",
      "<template>",
      "</template>",
      "&nbsp;",
      "<tr>",
      "</tr>",
    ];
    let tohum = 7;
    const rastgele = () => {
      tohum = (tohum * 1103515245 + 12345) % 2147483648;
      return tohum;
    };
    for (let n = 0; n < 2000; n++) {
      let x = "<p>";
      for (let j = rastgele() % 20; j > 0; j--) x += parcalar[rastgele() % parcalar.length];
      expect(gorunenMetin(x)).toBe(eski(x));
    }
    expect(gorunenMetin(`<p><a${"x".repeat(2001)}>`)).toBe(eski(`<p><a${"x".repeat(2001)}>`));
  });
});
