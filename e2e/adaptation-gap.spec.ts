import { test, expect } from "@playwright/test";
test.describe("private mental-health research synopsis", () => {
  test.skip(
    process.env.IO_RESEARCH_LOCAL_REVIEW !== "true",
    "private draft is absent from normal builds",
  );
  test("separates outcomes, exposes source data and preserves the release boundary", async ({
    page,
  }) => {
    await page.goto("/research/the-autonomous-society/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The Autonomous Society");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://independentobserver.org/research/the-autonomous-society/",
    );
    for (const name of ["Depression", "Anxiety", "ADHD", "Schizophrenia", "Psychosis"])
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    await expect(page.getByRole("table")).toContainText("20.9");
    await expect(
      page.getByText(/independent clinical or academic review are pending/),
    ).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    expect(
      await page
        .locator('a[href^="#"]')
        .evaluateAll((links) =>
          links.every((link) => document.getElementById((link as HTMLAnchorElement).hash.slice(1))),
        ),
    ).toBe(true);
    const schemas = (
      await page.locator('script[type="application/ld+json"]').allTextContents()
    ).join(" ");
    expect(schemas).toContain('"@type":"Article"');
    expect(schemas).not.toContain('"datePublished":"2026-12-22"');
  });
  test("connects the same book and research family", async ({ page }) => {
    await page.goto("/series/the-last-human-workforce/");
    await expect(
      page.getByRole("link", { name: "The Autonomous Society", exact: true }),
    ).toHaveAttribute("href", "/research/the-autonomous-society/");
    const schemas = (
      await page.locator('script[type="application/ld+json"]').allTextContents()
    ).join(" ");
    expect(schemas).toContain('"@type":"Book"');
    expect(schemas).toContain("In editorial development");
  });
});
