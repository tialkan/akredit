// Konsey 21: /deneyin betik çalışmadan da anlaşılır olmalı. Sekme listesi ve panel kabuğu sunucuda işlenir; ağır
// hesap modülleri yalnız tarayıcıda yüklenir. Yükleniyor iletisi durum bölgesidir; betik yoksa ne yapılacağı yazar.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AracSekmeleri } from "./sekmeler.tsx";

describe("araç sekmeleri, sunucu çıktısı", () => {
  const h = renderToStaticMarkup(createElement(AracSekmeleri));

  it("sekme adları ve panel kabukları HTML'dedir", () => {
    expect(h).toContain('role="tablist"');
    for (const ad of ["ÇK/PÇ hesabı", "Bologna denetimi", "Ölçüt arama"]) expect(h).toContain(ad);
    for (const id of ["ck", "bologna", "olcut"]) expect(h).toContain(`id="panel-${id}"`);
  });

  it("yükleniyor iletisi durum bölgesidir", () => {
    expect(h).toMatch(/role="status"[^>]*>Araç yükleniyor\./u);
  });

  it("betik kapalıysa noscript iletisi MCP yolunu gösterir", () => {
    expect(h).toContain("<noscript>");
    expect(h).toContain("JavaScript");
    expect(h).toContain('href="/mcp-kullan"');
  });

  it("ssr:false yalnız hesap panellerinde kalır", () => {
    const k = readFileSync(new URL("./sekmeler.tsx", import.meta.url), "utf8");
    expect(k.match(/ssr: false/gu)?.length).toBe(3);
  });
});
