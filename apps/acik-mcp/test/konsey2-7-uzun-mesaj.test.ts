// Konsey 2 madde 7: kullaniciMesaji 500 karakteri aşınca reddedilmez, kesilir; girdi kararı kesmeden önceki uzunlukla verilir.
import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";

const b = { simdi: () => new Date("2026-12-29T09:00:00Z") };
const basla = ACIK_ARACLAR.find((x) => x.ad === "akredit_basla");
if (!basla) throw new Error("akredit_basla yok");

// 50 satırlık, sekmeyle ayrılmış not tablosu: her satır ~14 karakter, toplam ~700 karakter (500 sınırını aşar).
const tablo = [
  "akredit bologna",
  ...Array.from({ length: 50 }, (_, i) => `S${i + 1}\t${60 + (i % 40)}\t${50 + (i % 30)}\t70`),
].join("\n");

describe("uzun kullaniciMesaji", () => {
  it("şemadan geçer", () => {
    expect(tablo.length).toBeGreaterThan(500);
    expect(basla.girdi.safeParse({ kullaniciMesaji: "akredit" }).success).toBe(true);
    expect(basla.girdi.safeParse({ kullaniciMesaji: tablo }).success).toBe(true);
  });
  it("araç çalışır ve girdi geldi sayılır", () => {
    const r = aracCalistir(basla, { kullaniciMesaji: tablo, odak: "3" }, b);
    expect(r.hata).toBe(false);
    // biome-ignore lint/suspicious/noExplicitAny: test erişimi
    const v = r.veri as any;
    expect(v.hocayaSimdiSor).toBe(false);
    expect(v.simdiYap ?? v.sonuc.simdiYap).toMatch(/girdiyi mesajında verdi/);
  });
});
