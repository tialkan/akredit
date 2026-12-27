// Tanıtım kutusu (konsey 20): süre, ilerleme çubuğu ve odakla kapanma yok; yalnız ana sayfada, ana bölgenin dışında.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

let yol = "/";
vi.mock("next/navigation", () => ({ usePathname: () => yol }));
const { Tanitim } = await import("./tanitim.tsx");

describe("tanıtım kutusu", () => {
  it("ana sayfada kapatma düğmesiyle çıkar; süre çubuğu yoktur", () => {
    yol = "/";
    const h = renderToStaticMarkup(createElement(Tanitim));
    expect(h).toContain('aria-label="Tanıtım"');
    expect(h).toContain('aria-label="Tanıtımı kapat"');
    expect(h).not.toContain("tanitim-sure");
  });

  it("öteki sayfalarda çıkmaz", () => {
    yol = "/proje";
    expect(renderToStaticMarkup(createElement(Tanitim))).toBe("");
  });

  it("kaynakta zamanlayıcı ya da odakla kapanma yoktur", () => {
    const k = readFileSync(new URL("./tanitim.tsx", import.meta.url), "utf8");
    expect(k).not.toMatch(/setTimeout|focusin|SURE_MS/u);
  });

  it("yerleşimde main'den sonra, footer'dan önce; ana sayfa içeriğinde değil", () => {
    const yer = readFileSync(new URL("../app/(site)/layout.tsx", import.meta.url), "utf8");
    const ana = readFileSync(new URL("../app/(site)/page.tsx", import.meta.url), "utf8");
    const i = yer.indexOf("<Tanitim />");
    expect(i).toBeGreaterThan(yer.indexOf("</main>"));
    expect(i).toBeLessThan(yer.indexOf("<footer"));
    expect(ana).not.toContain("<Tanitim");
  });
});
