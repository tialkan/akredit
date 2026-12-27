// Konsey 2026-12 madde 19 (b): site kendi anlatımında tek terim kullanır ("Akredit bağlantısı"). Uygulamadaki
// düğme ve bölüm adı ("Özel bağdaştırıcı ekle" gibi) yalnız “…” tırnağı içinde geçer; "eklenti" yalnız Chrome içindir.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GELISTIRICI_ARACLARI, KURULUM_ISTEGI, kurulumAdimlari, UYGULAMALAR } from "./kurulum.ts";

const TERIM = /bağdaştırıcı|bağlayıcı/iu;
/** “…” içindeki düğme adlarını çıkarır; geriye kalan metin sitenin kendi anlatımıdır. */
const tirnakDisi = (s: string) => s.replace(/“[^”]*”/gu, "");

const KOK = join(import.meta.dirname, "..");
const DOSYALAR = ["app/(site)/page.tsx", "app/(site)/mcp-kullan/page.tsx", "site/kurulum.ts"];

describe("konsey 19: site metninde tek terim", () => {
  it("site dosyalarında bağdaştırıcı/bağlayıcı yalnız tırnak içindeki düğme adı olarak geçer", () => {
    for (const d of DOSYALAR) {
      const satirlar = readFileSync(join(KOK, d), "utf8").split("\n");
      for (const satir of satirlar) expect(tirnakDisi(satir), d).not.toMatch(TERIM);
    }
  });

  it("MCP rehberinden gelen kurulum adımları ve kurulum isteği de aynı kurala uyar", () => {
    for (const u of [...UYGULAMALAR, ...GELISTIRICI_ARACLARI])
      for (const a of kurulumAdimlari(u)) {
        expect(tirnakDisi(a.yap), u.kimlik).not.toMatch(TERIM);
        expect(tirnakDisi(a.goreceginiz ?? ""), u.kimlik).not.toMatch(TERIM);
      }
    expect(tirnakDisi(KURULUM_ISTEGI)).not.toMatch(TERIM);
    expect(KURULUM_ISTEGI).toContain("Akredit bağlantısı");
  });

  it("Chrome dışındaki kurulum adımlarında 'eklenti' geçmez", () => {
    for (const u of [...UYGULAMALAR, ...GELISTIRICI_ARACLARI])
      for (const a of kurulumAdimlari(u)) expect(`${a.yap} ${a.goreceginiz ?? ""}`, u.kimlik).not.toMatch(/eklenti/iu);
  });
});
