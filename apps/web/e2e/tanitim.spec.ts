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
