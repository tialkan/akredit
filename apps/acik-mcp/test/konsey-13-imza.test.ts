// Konsey 2026-12 madde 13: imzalı ders kaydında bağlam (girdi özeti, hesap zamanı, yöntem), anahtar sürümü öneki
// ve canlıda imza anahtarı yoksa HTTP işleyicisinin açılmaması. Örnek veriler uydurmadır.

import { describe, expect, it } from "vitest";
import { acikMcpIsleyici } from "../src/http.ts";
import { ACIK_ARACLAR, aracCalistir } from "../src/index.ts";
import { imzaAnahtariVarMi } from "../src/kaynak-dogrula.ts";

const SIMDI = () => new Date("2026-12-28T10:00:00Z");
const calistir = (ad: string, girdi: unknown) => {
  const a = ACIK_ARACLAR.find((x) => x.ad === ad);
  if (!a) throw new Error(ad);
  return aracCalistir(a, girdi, { simdi: SIMDI });
};

type Kayit = Record<string, unknown> & { imza: string; girdiOzeti?: string; hesapZamani?: string };

function ders(puan: number) {
  const r = calistir("ck_pc_hesapla", {
    dersKodu: "ORN101",
    donem: "2025-2026 Güz",
    ciktilar: [{ kod: "Ö1" }],
    araclar: [
      { id: "f", agirlik: 100, sorular: [{ no: "1", tamPuan: 10, eslemeler: [{ ciktiKod: "Ö1", agirlik: 1 }] }] },
    ],
    puanlar: [
      { ogrenci: "o1", aracId: "f", soruNo: "1", puan },
      { ogrenci: "o2", aracId: "f", soruNo: "1", puan: 6 },
    ],
    matris: { Ö1: { P1: 3 } },
  });
  expect(r.hata).toBe(false);
  return (r.veri.sonuc as { programKaydi: Kayit }).programKaydi;
}

const birlestir = (kayit: unknown) => calistir("program_pc_hesapla", { dersler: [{ kayit }] });

describe("imzalı ders kaydı bağlamı (konsey 13)", () => {
  it("kayıt anahtar sürümü önekli, girdi özeti anahtarlı ve rakamsız, hesap zamanı ve yöntem taşır", () => {
    const k = ders(8);
    expect(k.imza).toMatch(/^k1\.[g-v]{32}$/u);
    expect(k.girdiOzeti).toMatch(/^[g-v]{32}$/u);
    expect(k.hesapZamani).toBe("2026-12-28T10:00:00.000Z");
    expect(k.girmeyeniSifirSay).toBe(false);
    expect(birlestir(k).hata).toBe(false);
  });

  it("aynı sayılı ama farklı girdili iki dersin girdi özeti farklıdır; özeti değişen kayıt doğrulanmaz", () => {
    // o1 = 8 ya da 4, o2 = 6: Ö1 ortalaması değişir, özet de değişir.
    const a = ders(8);
    const b = ders(4);
    expect(a.girdiOzeti).not.toBe(b.girdiOzeti);
    const r = birlestir({ ...a, girdiOzeti: b.girdiOzeti });
    expect(r.hata).toBe(true);
  });

  it("hesap zamanı ya da yöntem bayrağı değişen kayıt doğrulanmaz", () => {
    const k = ders(8);
    expect(birlestir({ ...k, hesapZamani: "2026-12-01T10:00:00.000Z" }).hata).toBe(true);
    expect(birlestir({ ...k, girmeyeniSifirSay: true }).hata).toBe(true);
  });

  it("k1 önekli kayıt geçmezse 'anahtar değişti' olasılığı açıklanır", () => {
    const k = ders(8);
    const r = birlestir({ ...k, imza: `k1.${"g".repeat(32)}` });
    expect(r.hata).toBe(true);
    expect(JSON.stringify(r.veri)).toMatch(/anahtar(ı)? değişti/u);
  });
});

describe("canlıda imza anahtarı zorunlu (konsey 13)", () => {
  const eski = process.env.AKREDIT_MCP_IMZA_ANAHTARI;
  const anahtarsiz = <T>(f: () => T): T => {
    delete process.env.AKREDIT_MCP_IMZA_ANAHTARI;
    try {
      return f();
    } finally {
      if (eski !== undefined) process.env.AKREDIT_MCP_IMZA_ANAHTARI = eski;
    }
  };

  it("HTTP kipinde anahtar yoksa işleyici açılmaz", () => {
    anahtarsiz(() => {
      expect(imzaAnahtariVarMi()).toBe(false);
      expect(() => acikMcpIsleyici({ imzaAnahtariZorunlu: true })).toThrow(/AKREDIT_MCP_IMZA_ANAHTARI/u);
    });
  });

  it("anahtar varsa açılır; yerel kipte (zorunlu değil) anahtarsız da açılır", () => {
    anahtarsiz(() => expect(() => acikMcpIsleyici({ imzaAnahtariZorunlu: false })).not.toThrow());
    process.env.AKREDIT_MCP_IMZA_ANAHTARI = "deneme-anahtari-0123456789";
    try {
      expect(() => acikMcpIsleyici({ imzaAnahtariZorunlu: true })).not.toThrow();
    } finally {
      if (eski === undefined) delete process.env.AKREDIT_MCP_IMZA_ANAHTARI;
      else process.env.AKREDIT_MCP_IMZA_ANAHTARI = eski;
    }
  });
});
