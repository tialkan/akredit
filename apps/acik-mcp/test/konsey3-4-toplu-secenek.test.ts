// Konsey3 madde 4: toplu özette numaralı seçenek toplu kayıt anlamına gelmez (ders numaralarıyla
// karışmasın); toplu kayıt açık sözcükle ('hepsini kaydet') onaylanır ve "0) menüye dön" seçeneği bulunur.
import { beforeEach, describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
import { pesinOnayBelleginiSifirla } from "../src/pesin-onay.ts";

beforeEach(() => pesinOnayBelleginiSifirla());

const b = { simdi: () => new Date("2026-12-27T09:00:00Z") };
const amac = { tr: "Kurgu biliminin temel kavramlarını tanıtmak ve uygulamalı örneklerle pekiştirmek." };
const ders = (kod: string) => ({ ders: { kod, ad: "Kurgu" }, obsAilesi: "proliz", alanlar: { amac } });

const ozet = (kodlar: string[]): string => {
  const a = ACIK_ARACLAR.find((x) => x.ad === "bologna_toplu_ozet");
  if (!a) throw new Error("araç yok");
  const r = aracCalistir(a, { dersler: kodlar.map(ders) }, b);
  expect(r.hata).toBe(false);
  // biome-ignore lint/suspicious/noExplicitAny: test erişimi
  return (r.veri as any).sonuc.hocayaGoster as string;
};

describe("toplu özet seçenekleri", () => {
  it("numaralı hiçbir seçenek toplu kayıt anlamına gelmez", () => {
    const metin = ozet(["KRG9001", "KRG9002", "KRG9003"]);
    const numarali = metin.split("\n").filter((s) => /^\d+\)/.test(s));
    expect(numarali.length).toBeGreaterThan(0);
    for (const s of numarali) {
      expect(s).not.toMatch(/kaydet|tamamını|hepsi/i);
    }
    // Toplu kayıt açık sözcükle onaylanır, ders sayısı ve kodları yinelenir.
    const toplu = metin.split("\n").find((s) => s.includes("'hepsini kaydet'"));
    expect(toplu).toBeDefined();
    expect(toplu).toContain("3 ders");
    expect(toplu).toContain("KRG9001, KRG9002, KRG9003");
  });

  it("0) Hiçbirini yazma, menüye dön seçeneği listede bulunur", () => {
    expect(ozet(["KRG9001", "KRG9002"]).split("\n")).toContain("0) Hiçbirini yazma, menüye dön");
  });

  it("dersler numarayla değil kodla anılır", () => {
    expect(ozet(["KRG9001", "KRG9002"])).not.toMatch(/\d\) KRG/);
  });
});
