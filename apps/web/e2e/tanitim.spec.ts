// Ana sayfadaki tanıtım kutusu (konsey 20): kendiliğinden kapanmaz, ana bölgenin dışındadır.
// WCAG 2.2.1: ekran okuyucunun sanal imleci fare ya da odak olayı üretmez; süreli kapanma okunmadan kaybettirir.
// WCAG 2.4.1 ve 2.4.3: "İçeriğe geç" ana bölgeye iner; ilk Sekme tanıtıma değil, sayfanın kendi içeriğine gider.
import { expect, test } from "@playwright/test";

test("tanıtım 10 saniye sonra da yerinde; yalnız kapatma düğmesiyle kapanır", async ({ page }) => {
  await page.goto("/");
  const kutu = page.getByRole("complementary", { name: "Tanıtım" });
  await expect(kutu).toBeVisible();
  await page.waitForTimeout(10_000);
  await expect(kutu).toBeVisible();
  await page.getByRole("link", { name: /Mükerrer Frekans/ }).focus();
  await page.locator("footer a").first().focus();
  await expect(kutu).toBeVisible();
  await page.getByRole("button", { name: "Tanıtımı kapat" }).click();
  await expect(kutu).toHaveCount(0);
});

test("tanıtım ana bölgenin dışında; h1 ondan önce, içeriğe geçten sonraki ilk Sekme ana bölgede", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main aside")).toHaveCount(0);
  const sira = await page.evaluate(() => {
    const h1 = document.querySelector("h1");
    const kutu = document.querySelector('aside[aria-label="Tanıtım"]');
    if (!h1 || !kutu) return null;
    return Boolean(h1.compareDocumentPosition(kutu) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(sira).toBe(true);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  const odak = await page.evaluate(() => {
    const e = document.activeElement;
    return { anaIcinde: Boolean(e?.closest("main")), adres: e?.getAttribute("href") ?? "" };
  });
  expect(odak.anaIcinde).toBe(true);
  expect(odak.adres).not.toContain("mukerrerfrekans");
});

test("tanıtım yalnız ana sayfada", async ({ page }) => {
  await page.goto("/proje");
  await expect(page.getByRole("complementary", { name: "Tanıtım" })).toHaveCount(0);
});

// Konsey 22 (b): ilk ekrandaki Önce/Sonra örneği başlık değildir; h1'den sonraki ilk başlık bölümün h2'sidir ve
// hiçbir başlık bir düzey atlamaz.
test("ana sayfada başlık sırası: tek h1, ardından bölüm h2'leri, düzey atlanmaz", async ({ page }) => {
  await page.goto("/");
  const basliklar = await page.locator("main").evaluate((m) =>
    [...m.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((h) => ({
      duzey: Number(h.tagName[1]),
      metin: h.textContent ?? "",
    })),
  );
  expect(basliklar.filter((b) => b.duzey === 1)).toHaveLength(1);
  expect(basliklar[0]?.duzey).toBe(1);
  expect(basliklar[1]?.duzey).toBe(2);
  expect(basliklar.some((b) => /^(Önce|Sonra):/u.test(b.metin.trim()))).toBe(false);
  const duzeyler = basliklar.map((b) => b.duzey);
  for (const [i, d] of duzeyler.entries()) {
    if (i > 0) expect(d - (duzeyler[i - 1] ?? 1)).toBeLessThanOrEqual(1);
  }
});
