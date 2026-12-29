// Konsey2 madde 12: toplu özette reddedilen peşin onay sayacı değiştirmez; kodu bilinmeyen ders sayılmaz;
// süresi dolan belirteçlerin iptal ve sayaç kayıtları bellekten silinir.
import { beforeEach, describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
import {
  PESIN_ONAY_DERS_SINIRI,
  PESIN_ONAY_OMRU_DK,
  pesinOnayBelirteciUret,
  pesinOnayBelleginiSifirla,
  pesinOnayBellekBoyutu,
  pesinOnayIptal,
  pesinOnayKullan,
} from "../src/pesin-onay.ts";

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
const amac = { tr: "Kurgu biliminin temel kavramlarını tanıtmak ve uygulamalı örneklerle pekiştirmek." };
const ders = (kod: string, obsAilesi = "proliz") => ({ ders: { kod, ad: "Kurgu" }, obsAilesi, alanlar: { amac } });
// Sınır 15: önce 15 farklı kodun hepsi sığmalı.
const sinirKadar = Array.from({ length: PESIN_ONAY_DERS_SINIRI }, (_, i) => `KRG${7000 + i}`);

describe("toplu özet: reddedilen peşin onay sayacı değiştirmez", () => {
  it("proliz dışı ders içeren karışık toplu girdi dersleri saymaz", () => {
    const { belirtec } = pesinOnayBelirteciUret(SIMDI);
    const t = calistir("bologna_toplu_ozet", {
      dersler: [ders("KRG9001"), ders("KRG9002", "genel")],
      pesinOnay: belirtec,
    });
    expect(t.sonuc.pesinOnayKaydi).toBeUndefined();
    expect(t.sonuc.pesinOnayReddi).toContain("Proliz");
    // KRG9001 ve KRG9002 sayılmadıysa 15 yeni ders hâlâ sığar.
    expect(pesinOnayKullan(belirtec, SIMDI, sinirKadar).durum).toBe("gecerli");
  });

  it("kodu bilinmeyen ders (yazılmaz) sınırdan pay yemez", () => {
    const { belirtec } = pesinOnayBelirteciUret(SIMDI);
    calistir("bologna_kopya_metni", { ...ders(""), pesinOnay: belirtec });
    calistir("bologna_toplu_ozet", { dersler: [ders(""), ders("")], pesinOnay: belirtec });
    expect(pesinOnayKullan(belirtec, SIMDI, sinirKadar).durum).toBe("gecerli");
  });

  it("proliz dışı tek ders de sayılmaz", () => {
    const { belirtec } = pesinOnayBelirteciUret(SIMDI);
    calistir("bologna_kopya_metni", { ...ders("KRG9001", "genel"), pesinOnay: belirtec });
    expect(pesinOnayKullan(belirtec, SIMDI, sinirKadar).durum).toBe("gecerli");
  });
});

describe("süresi dolan kayıtlar bellekten silinir", () => {
  it("iptal listesi ve sayaç süre dolunca budanır", () => {
    const a = pesinOnayBelirteciUret(SIMDI, "gh").belirtec;
    const c = pesinOnayBelirteciUret(SIMDI, "gi").belirtec;
    pesinOnayKullan(a, SIMDI, ["KRG1"]);
    pesinOnayIptal(c, SIMDI);
    expect(pesinOnayBellekBoyutu()).toEqual({ iptal: 1, sayac: 1 });
    // Ömür (90 dk) dolduktan sonraki herhangi bir kullanımda eski kayıtlar silinir.
    const sonra = new Date(SIMDI.getTime() + PESIN_ONAY_OMRU_DK * 60_000);
    const yeni = pesinOnayBelirteciUret(sonra, "gj").belirtec;
    pesinOnayKullan(yeni, sonra, ["KRG2"]);
    expect(pesinOnayBellekBoyutu()).toEqual({ iptal: 0, sayac: 1 });
  });
});
