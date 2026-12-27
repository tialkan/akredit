// Konsey 2026-12 madde 19: hocaya giden metinde araç adı geçmez; menü hocanın diliyle yazılır, kısaltmalar
// parantezde durur; engel_coz yanıtı hocaya giden ve asistana giden diye ikiye ayrılır.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
import { OGRENCI_VERISI_UYARISI } from "../src/not-tablosu.ts";
import { ACIK_ISTEMLER, baslangic, ORTAK_KURALLAR, odakBaslangici } from "../src/promptlar.ts";
import { ICERIK_TEYIT_SORUSU } from "../src/temel.ts";
import {
  baglayiciAdimlari,
  devamCumlesi,
  ENGELLER,
  GIRIS_KURALI_HOCAYA,
  ISTEMCILER,
  kurulumYardimiAraci,
  PAROLA_GUVENCESI,
} from "../src/yardim.ts";

const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: () => new Date("2026-12-28T10:00:00Z") });
};
// biome-ignore lint/suspicious/noExplicitAny: test yardımcı
const sonuc = (r: ReturnType<typeof calistir>) => r.veri.sonuc as any;

/** snake_case araç ya da alan adı (ör. engel_coz, claude_chrome). */
const ARAC_ADI = /\b[a-z]+_[a-z_]+\b/u;
/** Parantez dışında kalan, iki ve daha çok büyük harfli kısaltma (ÇK, PÇ, YÖKAK...). */
const parantezDisiKisaltma = (s: string) => s.replace(/\([^)]*\)/gu, "").match(/\p{Lu}{2,}/gu) ?? [];

describe("konsey 19: konuşma metinleri", () => {
  it("menü satırlarında kısaltma yalnız parantez içinde geçer", () => {
    const menu = baslangic().hocayaGoster;
    for (const satir of menu.split("\n")) expect(parantezDisiKisaltma(satir), satir).toEqual([]);
    expect(menu).toContain("3) Sınav notlarımdan öğrenme çıktılarına ulaşma oranını hesapla (ÇK/PÇ)");
    for (const satir of odakBaslangici("6").hocayaGoster.split("\n"))
      expect(parantezDisiKisaltma(satir), satir).toEqual([]);
  });

  it("akredit_basla hocayaGoster metinlerinde araç adı yok", () => {
    expect(baslangic().hocayaGoster).not.toMatch(ARAC_ADI);
    for (const no of ["1", "2", "3", "4", "5", "6"]) expect(odakBaslangici(no).hocayaGoster).not.toMatch(ARAC_ADI);
  });

  it("engel_coz yanıtı hocayaGoster ve asistanYonergesi diye ayrılır; hocaya giden metinde araç adı yok", () => {
    for (const engel of ENGELLER)
      for (const istemci of [undefined, ...ISTEMCILER]) {
        const s = sonuc(calistir("engel_coz", istemci ? { engel, istemci } : { engel }));
        expect(s.hocayaGoster, engel).toBeDefined();
        expect(s.asistanYonergesi, engel).toBeDefined();
        expect(JSON.stringify(s.hocayaGoster), `${engel} ${istemci}`).not.toMatch(ARAC_ADI);
        expect(s.hocayaGoster.adimlar.length).toBeGreaterThan(0);
      }
    // Asistanın kendi toparlaması ve kopya yedeği asistana gider, hocaya değil.
    const c = sonuc(calistir("engel_coz", { engel: "sayfa_okunamiyor" }));
    expect(c.asistanYonergesi.onceKendinDene).toContain("bologna_ayristir");
    expect(c.asistanYonergesi.obsyeYazmaYedegi).toContain("bologna_kopya_metni");
  });

  // (b) Kendi anlatımda tek terim: "Akredit bağlantısı". Uygulamadaki düğme adı yalnız “…” içinde geçer.
  const TERIM = /bağdaştırıcı|bağlayıcı/iu;
  const tirnakDisi = (x: string) => x.replace(/“[^”]*”/gu, "");

  it("kurulum adımlarında bağdaştırıcı/bağlayıcı yalnız tırnak içinde; eklenti yalnız Chrome için", () => {
    for (const istemci of ISTEMCILER)
      for (const a of baglayiciAdimlari(istemci)) {
        const metin = `${a.yap} ${a.goreceginiz ?? ""}`;
        expect(tirnakDisi(metin), istemci).not.toMatch(TERIM);
        if (istemci !== "claude_chrome")
          expect(metin.replace(/Chrome eklenti\p{L}*/gu, ""), istemci).not.toMatch(/eklenti/iu);
      }
    expect(kurulumYardimiAraci.aciklama).not.toMatch(TERIM);
    for (const engel of ENGELLER)
      expect(tirnakDisi(JSON.stringify(sonuc(calistir("engel_coz", { engel })).hocayaGoster)), engel).not.toMatch(
        TERIM,
      );
    const http = readFileSync(new URL("../src/http.ts", import.meta.url), "utf8");
    expect(http).toContain("Akredit bağlantısı olarak ekleyin");
  });

  // (c) Uyarı riskli girdiden hemen önce: ilk mesajda tek cümlelik güvence, ayrıntı giriş ekranında; öğrenci
  // verisi uyarısı tabloyu isteyen adımda.
  it("parola ayrıntısı giriş ekranında, ilk mesajda yalnız güvence; not tablosu uyarısı tabloyu isteyen adımda", () => {
    const akis = odakBaslangici("1").akis ?? "";
    const satirlar = akis.split("\n");
    const ilk = satirlar.findIndex((x) => x.includes(PAROLA_GUVENCESI));
    const giris = satirlar.findIndex((x) => x.includes(GIRIS_KURALI_HOCAYA));
    expect(ilk).toBeGreaterThanOrEqual(0);
    expect(satirlar[ilk]).not.toContain(GIRIS_KURALI_HOCAYA);
    expect(satirlar[giris]).toMatch(/Giriş ekranı gelince/u);
    expect(giris).toBeGreaterThan(ilk);
    expect(ORTAK_KURALLAR).toContain("Ayrıntılı uyarıyı giriş ekranı açılınca bir kez ver");

    expect(baslangic().hocayaGoster).not.toContain(OGRENCI_VERISI_UYARISI);
    const ck = (odakBaslangici("3").akis ?? "").split("\n");
    const uyari = ck.filter((x) => x.includes(OGRENCI_VERISI_UYARISI));
    expect(uyari).toHaveLength(1);
    expect(uyari[0]).toMatch(/Tabloyu istediğin mesajda/u);
  });

  // (d) Yeni sohbet gerekiyorsa tek satırlık devam cümlesi verilir.
  it("yeni sohbet gerektiğinde tek satırlık devam cümlesi verilir", () => {
    expect(devamCumlesi()).toBe("akredit bologna, OBS adresim: [OBS adresiniz]");
    expect(odakBaslangici("1").akis ?? "").toContain(devamCumlesi());
    const g = sonuc(calistir("engel_coz", { engel: "akredit_gorunmuyor" }));
    expect(JSON.stringify(g.hocayaGoster)).toContain(devamCumlesi());
  });

  // (e) "içerik teyidi: hoca" yerine numaralı teyit sorusu.
  it("'içerik teyidi: hoca' ifadesi kalmadı; yerine numaralı teyit sorusu var", () => {
    expect(ICERIK_TEYIT_SORUSU).toMatch(/1\) .*2\) /u);
    for (const i of ACIK_ISTEMLER) expect(i.metin({}), i.ad).not.toMatch(/içerik teyidi: hoca/iu);
    expect(ORTAK_KURALLAR).toContain(ICERIK_TEYIT_SORUSU);
    for (const d of ["bologna.ts", "promptlar.ts", "sunucu.ts"])
      expect(readFileSync(new URL(`../src/${d}`, import.meta.url), "utf8"), d).not.toMatch(/içerik teyidi: hoca/iu);
  });
});
