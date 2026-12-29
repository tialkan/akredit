// Konsey 2 madde 9: olcut_getir'in sonrakiAdim metni, olgunluk düzeyi olmayan ölçütte (program çerçeveleri)
// olgunluk_duzeyleri'ne yönlendirmez; YÖKAK alt ölçütünde yönlendirir.
import { describe, expect, it } from "vitest";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";

const b = { simdi: () => new Date("2026-12-29T09:00:00Z") };
const getir = ACIK_ARACLAR.find((x) => x.ad === "olcut_getir");
if (!getir) throw new Error("olcut_getir yok");

// biome-ignore lint/suspicious/noExplicitAny: test erişimi
const calistir = (g: Record<string, unknown>): any => {
  const r = aracCalistir(getir, g, b);
  expect(r.hata).toBe(false);
  return r.veri;
};

describe("olcut_getir sonrakiAdim", () => {
  it("mudek-yl ölçütünde olgunluk_duzeyleri geçmez", () => {
    const v = calistir({ kod: "1", cerceve: "mudek-yl" });
    expect(v.sonuc.olgunlukDuzeyiVar).toBe(false);
    expect(v.sonrakiAdim).not.toMatch(/olgunluk_duzeyleri/);
    // mudek-yl için ÖDR şablonu yok: oz_degerlendirme_iskeleti hata vereceği için önerilmez.
    expect(v.sonrakiAdim).not.toMatch(/oz_degerlendirme_iskeleti/);
  });
  it("şablonu olan program çerçevesinde iskeleti çerçeve koduyla önerir", () => {
    const v = calistir({ kod: "1", cerceve: "mudek-lisans" });
    expect(v.sonrakiAdim).not.toMatch(/olgunluk_duzeyleri/);
    expect(v.sonrakiAdim).toMatch(/oz_degerlendirme_iskeleti'ni cerceve: 'mudek-lisans' ile/);
  });
  it("YÖKAK alt ölçütünde olgunluk_duzeyleri'ne yönlendirir", () => {
    const v = calistir({ kod: "B.1.2" });
    expect(v.sonuc.olgunlukDuzeyiVar).toBe(true);
    expect(v.sonrakiAdim).toMatch(/olgunluk_duzeyleri/);
    expect(v.sonrakiAdim).toMatch(/oz_degerlendirme_iskeleti'ni cerceve vermeden/);
  });
  it("YÖKAK üst ölçütünde olgunluk_duzeyleri'ne yönlendirmez", () => {
    const v = calistir({ kod: "B" });
    expect(v.sonuc.olgunlukDuzeyiVar).toBe(false);
    expect(v.sonrakiAdim).not.toMatch(/olgunluk_duzeyleri/);
  });
});
