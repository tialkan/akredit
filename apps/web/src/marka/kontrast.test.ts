import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { belirtecleriOku, kontrastOrani } from "./kontrast.ts";

describe("kontrastOrani", () => {
  it("bilinen değerleri verir", () => {
    // Siyah/beyaz: (1 + 0.05) / (0 + 0.05) = 21.
    expect(kontrastOrani("#000000", "#ffffff")).toBeCloseTo(21, 5);
    // Aynı renk: 1.
    expect(kontrastOrani("#10325b", "#10325b")).toBe(1);
    // #767676 beyaz üstünde AA sınırındaki bilinen gri: L = 0.1812 → 1.05 / 0.2312 ≈ 4.54.
    expect(kontrastOrani("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });
});

const css = readFileSync(join(import.meta.dirname, "../app/globals.css"), "utf8");
const temalar = belirtecleriOku(css);

const ZEMINLER = ["zemin", "yuzey", "yuzey-2"];
/** [ön, arka, en düşük oran]. Metin 4.5:1 (1.4.3), metin dışı öğe 3:1 (1.4.11). */
const CIFTLER: [string, string, number][] = [
  ...["metin", "soluk", "vurgu", "petrol", "risk-dusuk", "risk-orta", "risk-yuksek"].flatMap((on) =>
    ZEMINLER.map((z): [string, string, number] => [on, z, 4.5]),
  ),
  ["vurgu-metin", "vurgu", 4.5],
  ["metin", "vurgu-zemin", 4.5],
  ["vurgu", "vurgu-zemin", 4.5],
  ["petrol", "petrol-zemin", 4.5],
  ["metin", "petrol-zemin", 4.5],
  ["risk-dusuk", "risk-dusuk-zemin", 4.5],
  ["risk-orta", "risk-orta-zemin", 4.5],
  ["risk-yuksek", "risk-yuksek-zemin", 4.5],
  ["metin", "isi-0", 4.5],
  ["metin", "isi-1", 4.5],
  ["metin", "isi-2", 4.5],
  ["metin", "isi-3", 4.5],
  ["isi-metin-koyu", "isi-4", 4.5],
  ["isi-metin-koyu", "isi-5", 4.5],
  ...ZEMINLER.map((z): [string, string, number] => ["odak", z, 3]),
  ...ZEMINLER.map((z): [string, string, number] => ["cizgi-guclu", z, 3]),
  // Odak çizgisi 2px dışarı kaydırılır (globals.css), bu yüzden düğme rengine değil çevresindeki zemine karşı ölçülür.
  ...ZEMINLER.map((z): [string, string, number] => ["isaret-a", z, 3]),
  ...ZEMINLER.map((z): [string, string, number] => ["isaret-onay", z, 3]),
  // Konsey 22. #157c80 (isaret-onay) / #e1f1f1 (petrol-zemin) ≈ 4,27:1: metin eşiğinin altında, bu yüzden yalnız
  // metin dışı (3:1) çift olarak sınanır. Petrol metin rengi #12696d'dir (--petrol), aşağıdaki testte bu ayrım korunur.
  ["isaret-onay", "petrol-zemin", 3],
  // Odak halkası (metin dışı, 1.4.11) renkli zeminli öğelerin çevresinde de 3:1'i geçmeli.
  ["odak", "vurgu-zemin", 3],
  ["odak", "petrol-zemin", 3],
  ["odak", "isi-0", 3],
  ["odak", "isi-1", 3],
];

describe.each(Object.entries(temalar))("%s tema", (_ad, renk) => {
  it.each(CIFTLER)("%s / %s ≥ %d", (on, arka, esik) => {
    const a = renk[on];
    const b = renk[arka];
    expect(a, `--${on} tanımlı değil`).toBeDefined();
    expect(b, `--${arka} tanımlı değil`).toBeDefined();
    expect(kontrastOrani(a as string, b as string)).toBeGreaterThanOrEqual(esik);
  });

  it("#157c80 petrol zeminde metin eşiğini geçmez; metin rengi ondan ayrıdır", () => {
    expect(renk["isaret-onay"]).toBe("#157c80");
    expect(renk["petrol-zemin"]).toBe("#e1f1f1");
    expect(kontrastOrani("#157c80", "#e1f1f1")).toBeLessThan(4.5);
    expect(renk.petrol).not.toBe(renk["isaret-onay"]);
  });

  it("risk renkleri birbirinden ve vurgudan ayrışır", () => {
    const r = ["risk-dusuk", "risk-orta", "risk-yuksek", "vurgu"].map((k) => renk[k]);
    expect(new Set(r).size).toBe(4);
  });
});

// Konsey 22 (d): #157c80 (isaret-onay, marka-petrol) #e1f1f1 zeminde 4.5'i geçmez; yalnız işaret ve dolgu içindir.
// Kaynakta metin rengi olarak kullanılırsa bu test düşer. Zemin (bg-), dolgu (fill) ve çizgi serbesttir.
const YASAK_METIN = [
  /\btext-(?:(?:isaret-onay|marka-petrol|petrol-zemin)\b|\[#(?:157c80|e1f1f1)\])/iu,
  /(?:^|[^-\w])color:\s*(?:var\(--(?:isaret-onay|marka-petrol|petrol-zemin)\)|#(?:157c80|e1f1f1)\b)/imu,
  /\bcolor=["'{]+#(?:157c80|e1f1f1)/iu,
  /\bcolor:\s*["'](?:#(?:157c80|e1f1f1)|var\(--(?:isaret-onay|marka-petrol|petrol-zemin)\))/iu,
];
const metinRengiIhlali = (k: string) => YASAK_METIN.some((d) => d.test(k));

function kaynaklar(dizin: string): string[] {
  return readdirSync(dizin, { withFileTypes: true }).flatMap((g) => {
    const yol = join(dizin, g.name);
    if (g.isDirectory()) return kaynaklar(yol);
    return /\.(?:tsx?|css)$/u.test(g.name) && !/\.test\.tsx?$/u.test(g.name) ? [yol] : [];
  });
}

describe("düşük kontrastlı petrol metin olarak kullanılmaz", () => {
  it("tarayıcı yasak kullanımları yakalar, serbest kullanımları geçirir", () => {
    expect(metinRengiIhlali('<p className="text-isaret-onay">')).toBe(true);
    expect(metinRengiIhlali('<p className="mt-1 text-marka-petrol">')).toBe(true);
    expect(metinRengiIhlali('<p className="text-[#157C80]">')).toBe(true);
    expect(metinRengiIhlali(".x { color: var(--isaret-onay); }")).toBe(true);
    expect(metinRengiIhlali(".x {\n  color: #157c80;\n}")).toBe(true);
    expect(metinRengiIhlali('style={{ color: "#157c80" }}')).toBe(true);
    expect(metinRengiIhlali('<p className="text-petrol bg-petrol-zemin">')).toBe(false);
    expect(metinRengiIhlali(".x { background-color: #e1f1f1; fill: #157c80; }")).toBe(false);
  });

  it("src altında hiçbir dosya #157c80 ya da #e1f1f1'i metin rengi yapmaz", () => {
    const ihlal = kaynaklar(join(import.meta.dirname, "..")).filter((y) => metinRengiIhlali(readFileSync(y, "utf8")));
    expect(ihlal).toEqual([]);
  });

  it("tema bu renkleri metin sınıfı olarak sunmaz", () => {
    expect(css).not.toMatch(/--color-(?:isaret-onay|marka-petrol)\s*:/u);
  });
});

describe("uygulama simgesi", () => {
  it("panel manifest simgesi marka dosyasıyla aynıdır", async () => {
    const { SIMGE_SVG } = await import("../app/panel/onaylar/mobil.ts");
    const dosya = readFileSync(join(import.meta.dirname, "../../public/marka/uygulama-simgesi.svg"), "utf8").trim();
    expect(SIMGE_SVG).toBe(dosya);
  });
});
