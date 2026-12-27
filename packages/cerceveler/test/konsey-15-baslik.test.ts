// Konsey 2026-12 madde 15 (c): resmî belgede başlığı olmayan program ölçütü (ham başlık = kod) için
// başlık metnin ilk cümlesinden kısaltılarak türetilir ve "ic" olarak işaretlenir; resmî metin değişmez.

import { describe, expect, it } from "vitest";
import { baslikTuret, MUDEK_LISANS_3_1, MUDEK_LISANS_3_1_HAM, PROGRAM_CERCEVELERI, tumOlcutler } from "../src/index.ts";

describe("başlıksız ölçüt", () => {
  it("mudek-lisans 3.2 başlığı kod değil, ilk cümleden türetilmiş ve 'ic'", () => {
    const o = tumOlcutler(MUDEK_LISANS_3_1.olcutler).find((x) => x.kod === "3.2");
    const ham = MUDEK_LISANS_3_1_HAM.find((x) => x.kod === "3.2");
    expect(o?.baslik).not.toBe("3.2");
    expect(o?.baslikDurumu).toBe("ic");
    // Resmî metin aynen kalır.
    expect(o?.metin).toBe(ham?.metin);
    expect(o?.metinDurumu).toBe("resmi");
    expect(ham?.metin.startsWith((o?.baslik ?? "x").replace(/…$/u, ""))).toBe(true);
  });

  it("hiçbir program ölçütünün başlığı kodunun kendisi değil", () => {
    for (const c of PROGRAM_CERCEVELERI)
      for (const o of tumOlcutler(c.olcutler)) {
        expect(o.baslik, `${c.kod} ${o.kod}`).not.toBe(o.kod);
        if (o.baslikDurumu !== "resmi") expect(o.baslikDurumu).toBe("ic");
      }
  });

  it("baslikTuret: ilk cümleyi alır, uzunsa sözcük sınırında kısaltır", () => {
    expect(baslikTuret("Kısa cümle. İkinci cümle.")).toBe("Kısa cümle");
    // 80 karakterlik sınır: "a " x 50 = 100 karakter, ilk cümle sonu yok.
    const t = baslikTuret("kelime ".repeat(20).trim());
    expect(t.endsWith("…")).toBe(true);
    expect(t.length).toBeLessThanOrEqual(81);
    expect("kelime ".repeat(20).startsWith(t.slice(0, -1))).toBe(true);
  });
});
