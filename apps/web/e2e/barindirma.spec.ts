// ADR 0008 uçtan uca: barındırma bayrağı kapalıyken (üretim varsayılanı) ana sayfa MCP'yi öne çıkarır ve durum
// notunu gösterir; kurum açma, pilot başvurusu ve giriş yeni kayıt almaz; demo ve /mcp çalışmaya devam eder.
// Bayrak açıkken aynı akışlar kurulum.spec.ts ve pilot.spec.ts'te ana sunucuda sınanır.

import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { KAPALI_ADRESI } from "./yardim/ortam.ts";

const ETIKETLER = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

async function axe(page: Page) {
  const sonuc = await new AxeBuilder({ page }).withTags(ETIKETLER).analyze();
  expect(sonuc.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

async function durumNotuVar(page: Page) {
  const durum = page.getByRole("region", { name: "Durum" });
  await expect(durum).toBeVisible();
  await expect(durum).toContainText("Platform tamamlandı");
  await expect(durum).toContainText("sponsor bulunana kadar sunulmuyor");
  await expect(durum.getByRole("link", { name: "Sponsor olmak için iletişim: LinkedIn" })).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/tialkan/",
  );
}

test.describe("barındırma kapalı (varsayılan)", () => {
  test.use({ baseURL: KAPALI_ADRESI, viewport: { width: 1440, height: 900 } });

  test("ana sayfa: ilk ekranda adım gezintisi, sayfada MCP adresi; başlıkta giriş ve kurum açma yok", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Akreditasyon ve Bologna yardımcısı");
    await expect(page.getByRole("navigation", { name: "Kurulum adımları" })).toBeInViewport();
    await expect(page.locator("section[aria-labelledby='adim-3']")).toContainText("https://akredit.org/mcp");
    const ust = page.locator("header").first();
    await expect(ust.getByRole("link", { name: "Giriş", exact: true })).toHaveCount(0);
    await expect(ust.getByRole("link", { name: "Kurumunuzu açın" })).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Site menüsü" }).getByRole("link")).toHaveText([
      "Nasıl kurulur",
      "Proje ayrıntıları",
      "İletişim",
    ]);
    await expect(page.getByRole("link", { name: /Pilot kurum/u })).toHaveCount(0);
    await axe(page);
  });

  test("proje ayrıntıları: askıdaki sayfalar Askıda, durum notu ve sponsor çağrısı var", async ({ page }) => {
    await page.goto("/proje");
    for (const y of ["/kurum-ac", "/pilot", "/giris", "/giris-ve-hesap"])
      await expect(page.locator(`[data-proje-sayfasi="${y}"] [data-durum]`), y).toHaveText("Askıda");
    await expect(page.locator('[data-proje-sayfasi="/mcp-kullan"] [data-durum]')).toHaveText("Çalışıyor");
    await durumNotuVar(page);
    await axe(page);
    await page.goto("/pilot");
    await expect(page.locator("[data-sayfa-durumu] [data-durum]")).toHaveText("Askıda");
  });

  test("kurum açma: form yok, durum ve sponsor çağrısı var", async ({ page }) => {
    await page.goto("/kurum-ac");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kurumunuzu açın");
    await expect(page.getByText("akredit.org'da kurum açma şu an kapalı.", { exact: false })).toBeVisible();
    await durumNotuVar(page);
    await expect(page.getByLabel("Kurumun adı")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Doğrulama bağlantısı gönder" })).toHaveCount(0);
    await axe(page);
    await page.goto("/kurum-ac/dogrula?b=abcdefghijklmnopqrstuvwxyz");
    await expect(page.getByText("Kurum açma şu an kapalı.", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Kurumu aç" })).toHaveCount(0);
  });

  test("pilot: form yok, durum ve sponsor çağrısı var", async ({ page }) => {
    await page.goto("/pilot");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pilot uygulama");
    await expect(page.getByText("Pilot başvurusu şu an kapalı.", { exact: false })).toBeVisible();
    await durumNotuVar(page);
    await expect(page.getByLabel("Kurumun adı")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Başvuruyu gönder" })).toHaveCount(0);
    await axe(page);
  });

  test("giriş: form yok, durum var", async ({ page }) => {
    await page.goto("/giris");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Giriş");
    await durumNotuVar(page);
    await expect(page.getByRole("textbox")).toHaveCount(0);
    await axe(page);
  });

  test("yeni kayıt uçları 503 döner ve ne yapılacağını söyler", async ({ request }) => {
    for (const uc of ["/api/pilot", "/api/kurum-acilisi", "/api/kurum-acilisi/dogrula"]) {
      const y = await request.post(uc, { headers: { origin: KAPALI_ADRESI }, data: {} });
      expect(y.status(), uc).toBe(503);
      expect((await y.json()).hata, uc).toContain("iletişim sayfasına");
    }
  });

  test("askıdaki sayfalar ne hedeflendiğini anlatır; form uçları ve panel tanıtıma yönlenir", async ({
    page,
    request,
  }) => {
    for (const yol of ["/kurum-ac", "/pilot", "/giris", "/davet", "/kurulum", "/kurum-demosu"]) {
      await page.goto(yol);
      const t = page.getByRole("region", { name: "Hizmet açılınca burada" });
      await expect(t, yol).toBeVisible();
      await expect(t.getByRole("link", { name: "Tarayıcıda deneyin" }), yol).toHaveAttribute("href", "/deneyin");
    }
    for (const [uc, yol] of [
      ["/api/deneyin", "/kurum-demosu"],
      ["/api/deneyin/cikis", "/kurum-demosu"],
      ["/api/pilot", "/pilot"],
      ["/api/kurum-acilisi", "/kurum-ac"],
      ["/api/kurum-acilisi/dogrula", "/kurum-ac"],
      ["/api/davet", "/davet"],
    ] as const) {
      const y = await request.get(uc, { maxRedirects: 0 });
      expect(y.status(), uc).toBe(303);
      expect(y.headers().location, uc).toBe(yol);
    }
  });

  test("demo etkilenmez: rol seçimi panele götürür", async ({ page }) => {
    await page.goto("/proje");
    // Bu sunucu örnek veri derlemesidir (AKREDIT_ORNEK_VERI=1), demo bayrağı açık: demo satırı "Çalışıyor" görünür
    // (gecerliDurum, inceleme 2026-12). Örnek verisiz üretimdeki "Askıda" durumu src/site/site.test.ts'te sınanır.
    await expect(page.locator('[data-proje-sayfasi="/kurum-demosu"] [data-durum]')).toHaveText("Çalışıyor");
    await expect(page.locator('[data-proje-sayfasi="/deneyin"] [data-durum]')).toHaveText("Çalışıyor");
    await page.getByRole("link", { name: "Demo: Örnek Üniversitesi" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Barındırılan kurum demosu");
    await expect(page.getByRole("button", { name: "Öğretim elemanı olarak dene" })).toBeVisible();
  });

  test("MCP etkilenmez: araç listesi döner", async ({ request }) => {
    const y = await request.post("/mcp", {
      headers: { accept: "application/json, text/event-stream", "content-type": "application/json" },
      data: { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} },
    });
    expect(y.status()).toBe(200);
    const govde = await y.text();
    expect(govde).toContain('"tools"');
    expect(govde).toContain("Rapor dil denetimi");
  });
});
