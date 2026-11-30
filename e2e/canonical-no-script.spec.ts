import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";

test("every released canonical page is readable on mobile with JavaScript disabled", async ({
  browser,
  baseURL,
  isMobile,
}) => {
  test.skip(!isMobile, "One complete mobile crawl; desktop journeys run in the existing suite");
  test.setTimeout(120000);
  const routes = [...readFileSync("dist/sitemap.xml", "utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map(
    (m) => new URL(m[1]).pathname,
  );
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 393, height: 852 },
  });
  try {
    const page = await context.newPage();
    for (const route of routes) {
      const response = await page.goto(new URL(route, baseURL).href);
      expect(response?.status(), route).toBe(200);
      await expect(page.locator("h1"), route).toHaveCount(1);
      const evidence = await page.evaluate(() => ({
        text: document.querySelector("main")?.textContent?.trim().length ?? 0,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      }));
      expect(evidence.text, route).toBeGreaterThan(80);
      expect(evidence.overflow, route).toBeLessThanOrEqual(1);
    }
  } finally {
    await context.close();
  }
});
