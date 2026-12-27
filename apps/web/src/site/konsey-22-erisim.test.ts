// Konsey 22: belirme içeriği saydamlıkla gizlemez, ilk ekrandaki örnek başlık düzenini bozmaz, kopyala düğmeleri
// adıyla okunur.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { elleKopyalaIletisi, KopyalaKutusu } from "./kopyala.tsx";

const oku = (yol: string) => readFileSync(new URL(yol, import.meta.url), "utf8");

describe("belirme", () => {
  it("bekleyen bölüm saydamlaşmaz; yalnız konum değişir", () => {
    const css = oku("../app/globals.css");
    // Kural taşınır ya da adı değişirse eşleşme boş kalır; boş dizeyle sessizce geçmesin diye önce varlık sınanır.
    const kural = css.match(/\[data-belir="bekliyor"\]\s*\{([^}]*)\}/u)?.[1];
    expect(kural, "bekliyor kuralı bulunamadı").toBeDefined();
    expect(kural).toContain("transform");
    expect(kural).not.toMatch(/opacity/u);
    const gecis = css.match(/\.belirme-hazir \[data-belir\]\s*\{([^}]*)\}/u)?.[1];
    expect(gecis, "geçiş kuralı bulunamadı").toBeDefined();
    expect(gecis).toContain("transition");
    expect(gecis).not.toMatch(/opacity/u);
  });
});

describe("ilk ekran örneği", () => {
  // Oluşan sayfadaki başlık sırası e2e/tanitim.spec.ts'te sınanır; bu yalnız hızlı kaynak denetimidir.
  it("Önce/Sonra satırları başlık değildir", () => {
    const k = oku("../app/(site)/page.tsx");
    const govde = k.slice(k.indexOf("function OnceSonra"), k.indexOf("</figure>", k.indexOf("function OnceSonra")));
    expect(govde).not.toMatch(/<h[1-6]/u);
    expect(govde).toContain("Önce:");
    expect(govde).toContain("Sonra:");
  });
});

describe("kopyala düğmesi", () => {
  it("erişilebilir adı etiketi taşır", () => {
    const h = renderToStaticMarkup(createElement(KopyalaKutusu, { metin: "x", etiket: "Akredit'in adresi" }));
    expect(h).toContain('aria-label="Kopyala: Akredit&#x27;in adresi"');
    const g = renderToStaticMarkup(createElement(KopyalaKutusu, { metin: "x", etiket: "Metin", gizli: true }));
    // Gizli kipte görünen metin "Metni kopyala"dır; WCAG 2.5.3 gereği ad onunla başlar (eski "Kopyala: ..." değil).
    expect(g).toContain('aria-label="Metni kopyala: Metin"');
    expect(g).toContain(">Metni kopyala</button>");
  });

  it("hata iletisi platforma göre kısayol söyler", () => {
    expect(elleKopyalaIletisi("MacIntel")).toContain("⌘C");
    expect(elleKopyalaIletisi("iPhone")).toContain("⌘C");
    expect(elleKopyalaIletisi("Win32")).toContain("Ctrl+C");
    expect(elleKopyalaIletisi("")).toContain("Ctrl+C");
  });
});
