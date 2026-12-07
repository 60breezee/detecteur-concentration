import { test, expect, Page } from "@playwright/test";

async function setupStandaloneMode(page: Page, method: "navigator" | "display-mode") {
  if (method === "navigator") {
    await page.addInitScript(() => {
      Object.defineProperty(window.navigator, "standalone", {
        get: () => true,
        configurable: true,
      });
    });
  } else if (method === "display-mode") {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript(() => {
      const originalMatchMedia = window.matchMedia.bind(window);
      window.matchMedia = (query: string) => {
        if (query === "(display-mode: standalone)") {
          return {
            matches: true,
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => true,
          } as MediaQueryList;
        }
        return originalMatchMedia(query);
      };
    });
  }
}

test.describe("InstallButton", () => {
  test.describe("Standalone mode detection", () => {
    test("should not show button when navigator.standalone is true (iOS)", async ({ page }) => {
      await setupStandaloneMode(page, "navigator");
      await page.goto("/");
      
      await page.waitForTimeout(500);
      
      const button = page.locator('button[aria-label="Installer l\'app"]');
      await expect(button).not.toBeVisible();
    });

    test("should not show button when display-mode is standalone", async ({ page }) => {
      await setupStandaloneMode(page, "display-mode");
      await page.goto("/");
      
      await page.waitForTimeout(500);
      
      const button = page.locator('button[aria-label="Installer l\'app"]');
      await expect(button).not.toBeVisible();
    });

    test("should show button in normal browser context", async ({ page }) => {
      await page.goto("/");
      
      await page.waitForSelector('button[aria-label="Installer l\'app"]', {
        state: "visible",
        timeout: 5000,
      });
      
      const button = page.locator('button[aria-label="Installer l\'app"]');
      await expect(button).toBeVisible();
    });
  });

  test.describe("Launch marker", () => {
    test("should hide button when opened with ?source=pwa", async ({ page }) => {
      await page.goto("/?source=pwa");
      
      await page.waitForTimeout(500);
      
      const button = page.locator('button[aria-label="Installer l\'app"]');
      await expect(button).not.toBeVisible();
    });

    test("should remember installation via localStorage", async ({ page }) => {
      await page.goto("/?source=pwa");
      await page.waitForTimeout(500);
      
      const installed = await page.evaluate(() => localStorage.getItem("pwa-installed"));
      expect(installed).toBe("1");
      
      await page.goto("/");
      await page.waitForTimeout(500);
      
      const button = page.locator('button[aria-label="Installer l\'app"]');
      await expect(button).not.toBeVisible();
    });
  });

  test.describe("iOS Safari behavior", () => {
    test.use({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" });

    test("should show button on iOS Safari initially", async ({ page }) => {
      await page.goto("/");
      
      const button = page.locator('button[aria-label="Installer l\'app"]');
      await expect(button).toBeVisible({ timeout: 5000 });
    });

    test("should switch to quiet mode after showing instructions", async ({ page }) => {
      await page.goto("/");
      
      const button = page.locator('button[aria-label="Installer l\'app"]');
      await expect(button).toBeVisible({ timeout: 5000 });
      
      const initialSize = await button.evaluate((el) => ({
        width: el.clientWidth,
        height: el.clientHeight,
      }));
      
      await button.click();
      
      const sheet = page.locator('h2:has-text("Installer l\'application")');
      await expect(sheet).toBeVisible();
      
      const closeButton = page.locator('button[aria-label="Fermer"]');
      await closeButton.click();
      
      await expect(sheet).not.toBeVisible();
      
      await page.reload();
      await page.waitForTimeout(500);
      
      await expect(button).toBeVisible();
      
      const quietSize = await button.evaluate((el) => ({
        width: el.clientWidth,
        height: el.clientHeight,
      }));
      
      expect(quietSize.width).toBeLessThan(initialSize.width);
      expect(quietSize.height).toBeLessThan(initialSize.height);
    });
  });

  test.describe("Chrome/Android appinstalled event", () => {
    test("should hide button after appinstalled event", async ({ page }) => {
      await page.goto("/");
      
      const button = page.locator('button[aria-label="Installer l\'app"]');
      await expect(button).toBeVisible({ timeout: 5000 });
      
      await page.evaluate(() => {
        window.dispatchEvent(new Event("appinstalled"));
      });
      
      await page.waitForTimeout(500);
      
      await expect(button).not.toBeVisible();
      
      const installed = await page.evaluate(() => localStorage.getItem("pwa-installed"));
      expect(installed).toBe("1");
    });
  });

  test.describe("No hydration flash", () => {
    test("should not show button briefly before hiding in standalone mode", async ({ page }) => {
      await setupStandaloneMode(page, "display-mode");
      
      let buttonWasVisible = false;
      
      page.on("console", (msg) => {
        if (msg.type() === "log" && msg.text().includes("InstallButton visible")) {
          buttonWasVisible = true;
        }
      });
      
      await page.goto("/");
      
      await page.waitForTimeout(1000);
      
      const button = page.locator('button[aria-label="Installer l\'app"]');
      const wasVisible = await button.isVisible().catch(() => false);
      
      expect(wasVisible).toBe(false);
      expect(buttonWasVisible).toBe(false);
    });
  });
});
