import { test, expect } from "@playwright/test";

test.describe("Bell'evento site", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/index.html");
  });

  test("loads with RTL + correct title", async ({ page }) => {
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page).toHaveTitle(/بيل إيفينتو/);
  });

  test("preloader disappears", async ({ page }) => {
    await page.waitForTimeout(1600);
    await expect(page.locator("#preloader")).toBeHidden();
  });

  test("hero shows headline and rating", async ({ page }) => {
    await expect(page.locator("h1")).toContainText("نكهة");
    await expect(page.getByText("تقييم على خرائط قوقل")).toBeVisible();
  });

  test("all images reference existing files (no 404)", async ({ page }) => {
    const imgs = await page.locator("img").all();
    for (const img of imgs) {
      const natural = await img.evaluate((el: HTMLImageElement) => el.naturalWidth);
      expect(natural).toBeGreaterThan(0);
    }
  });

  test("JSON-LD Restaurant with rating present", async ({ page }) => {
    const ld = await page.locator('script[type="application/ld+json"]').textContent();
    expect(ld).toContain('"@type":"Restaurant"');
    expect(ld).toContain('"ratingValue":"4.7"');
    expect(ld).toContain('"servesCuisine":"Italian"');
  });

  test("mobile menu opens full-screen and closes", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("#burger").click();
    const menu = page.locator("#mMenu");
    await expect(menu).toHaveClass(/open/);
    const box = await menu.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(380);
    await page.locator("#mClose").click();
    await expect(menu).not.toHaveClass(/open/);
  });

  test("no horizontal scroll at 390px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow).toBeFalsy();
  });

  test("reservation form validates and builds WhatsApp link", async ({ page }) => {
    await page.locator("#name").fill("سعد");
    await page.locator("#phone").fill("0535800027");
    await page.locator("#guests").selectOption({ index: 2 });
    const popupPromise = page.waitForEvent("popup");
    await page.locator("#reserveForm button[type=submit]").click();
    await expect(page.locator("#toast")).toHaveClass(/show/);
    const popup = await popupPromise;
    expect(popup.url()).toContain("wa.me/966535800027");
  });

  test("lightbox opens on gallery click", async ({ page }) => {
    await page.locator("#gallery .gitem").first().click();
    await expect(page.locator("#lightbox")).toHaveClass(/open/);
    await page.locator("#lbClose").click();
    await expect(page.locator("#lightbox")).not.toHaveClass(/open/);
  });

  test("FABs present with correct links", async ({ page }) => {
    await expect(page.locator('.fab--wa')).toHaveAttribute("href", /wa\.me\/966535800027/);
    await expect(page.locator('.fab--call')).toHaveAttribute("href", /tel:0535800027/);
    await expect(page.locator('.fab--map')).toHaveAttribute("href", /google\.com\/maps/);
  });
});
