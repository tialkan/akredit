// Konsey 2026-12 madde 18: (a) desteklenmeyen kurul kodu sorulduğunda genel girdi hatası yerine açık
// 'henüz yok' yanıtı döner, ölçüt metni üretilmez, hoca YÖKAK kurumsal ölçütlerine yönlendirilir.
// (b) olcut_ara kaynak dizisinde 'sayfa: null' kalmaz. (c) Ölçüt belgesi ile ek belgenin sürümü
// uyuşmuyorsa (SABAK ölçüt R4, ÖDR Revizyon 5) 'güncelliği kurumdan teyit edin' notu çıkar.

import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";

const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: () => new Date("2026-12-28T10:00:00Z") });
};

type V = { sonuc: Record<string, unknown>; kaynak: { sayfa?: number | null }[] };

describe("kapsam dışı kurul", () => {
  for (const ad of ["olcut_ara", "olcut_getir"])
    it(`${ad}: bilinmeyen kurul 'henüz yok' döner, ölçüt üretmez`, () => {
      const r = calistir(ad, { sorgu: "paydaş", kod: "1.1", cerceve: "tip-mezuniyet-oncesi" });
      expect(r.hata).toBe(false);
      const v = r.veri as V;
      expect(v.sonuc.destekleniyor).toBe(false);
      expect(String(v.sonuc.mesaj)).toContain("henüz yok");
      expect(String(v.sonuc.mesaj)).toContain("YÖKAK");
      expect(v.sonuc).not.toHaveProperty("olcutler");
      expect(v.sonuc).not.toHaveProperty("olcut");
      expect(v.sonuc.desteklenenler).toContain("sabak-genel");
      expect(v.kaynak).toEqual([]);
    });
});

describe("SABAK arama yanıtı", () => {
  const v = calistir("olcut_ara", { sorgu: "program", cerceve: "sabak-genel" }).veri as V;
  it("üst düzeyde null sayfa yok", () => {
    expect(v.kaynak.length).toBeGreaterThan(0);
    expect(v.kaynak.some((k) => k.sayfa === null)).toBe(false);
  });
  it("sürüm notu var", () => {
    expect(String(v.sonuc.surumNotu)).toContain("teyit edin");
    expect(String(v.sonuc.surumNotu)).toContain("R4");
  });
  it("olcut_getir yanıtında da sürüm notu var", () => {
    const g = calistir("olcut_getir", { kod: "1", cerceve: "sabak-genel" }).veri as V;
    expect(String(g.sonuc.surumNotu)).toContain("teyit edin");
  });
  it("sürümleri uyan MÜDEK lisansta not yok", () => {
    const m = calistir("olcut_ara", { sorgu: "program", cerceve: "mudek-lisans" }).veri as V;
    expect(m.sonuc).not.toHaveProperty("surumNotu");
  });
});

it("YÖKAK varsayılan aramada sürüm notu çıkmaz (3.1 ana başlıkları bilerek kullanılır)", () => {
  const v = calistir("olcut_ara", { sorgu: "paydaş" }).veri as V;
  expect(v.sonuc).not.toHaveProperty("surumNotu");
});

// Denetim bulgusu: serbest metin girdisi tam eşleşme arayınca 'MÜDEK', 'sabak' gibi desteklenen kurullar
// 'henüz yok' alıyordu. Eşleşme harf farkını ve Türkçe karakteri yok sayar; kurul adı birden çok
// çerçeveye denk gelirse 'birini seçin' döner, tek çerçeveye denk gelirse o çerçeve kullanılır.
describe("kurul adı eşleşmesi", () => {
  it("'MÜDEK' ve 'mudek' birden çok çerçeveye denk gelir: seçim istenir, 'henüz yok' denmez", () => {
    for (const cerceve of ["MÜDEK", "mudek", " Müdek "]) {
      const v = calistir("olcut_ara", { sorgu: "program", cerceve }).veri as V;
      expect(v.sonuc.destekleniyor).toBe(true);
      expect(v.sonuc.secimGerekli).toBe(true);
      expect(v.sonuc.adaylar).toEqual(["mudek-lisans", "mudek-yl"]);
      expect(String(v.sonuc.mesaj)).not.toContain("henüz yok");
      expect(v.sonuc).not.toHaveProperty("olcutler");
    }
  });
  it("'SABAK-genel', 'sabak' ve 'MÜDEK Lisans' tek çerçeveye denk gelir: ölçüt döner", () => {
    // İkinci değer: çerçevenin yanıttaki adında geçen kurul adı (sonuc.cerceve).
    for (const [cerceve, ad] of [
      ["SABAK-genel", "SABAK"],
      ["sabak", "SABAK"],
      ["MÜDEK Lisans", "MÜDEK"],
    ]) {
      const v = calistir("olcut_ara", { sorgu: "program", cerceve }).veri as V;
      expect(v.sonuc.destekleniyor, cerceve).not.toBe(false);
      expect(v.sonuc, cerceve).toHaveProperty("olcutler");
      const g = calistir("olcut_getir", { kod: "1", cerceve }).veri as V;
      expect(g.sonuc.destekleniyor, cerceve).not.toBe(false);
      expect(String(g.sonuc.cerceve), cerceve).toContain(ad);
    }
  });
  it("kapsam dışı yanıtı istenen metni geri yazmaz", () => {
    const v = calistir("olcut_ara", { sorgu: "x", cerceve: "tip-mezuniyet-oncesi" }).veri as V;
    expect(v.sonuc).not.toHaveProperty("istenen");
    expect(JSON.stringify(v)).not.toContain("tip-mezuniyet");
  });
});
