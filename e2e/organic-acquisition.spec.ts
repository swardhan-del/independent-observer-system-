import { test, expect } from "@playwright/test";

for (const [route, articleId, articleType, cta] of [
  [
    "/research/the-last-human-workforce/",
    "the-last-human-workforce",
    "research",
    "article-follow-updates",
  ],
  [
    "/library/documents/who-deported-more/",
    "who-deported-more",
    "document",
    "reader-follow-updates",
  ],
]) {
  test(`article Join intent and newsletter outbound remain distinct from subscription: ${articleType}`, async ({
    page,
    baseURL,
  }) => {
    // The existing dev transport only logs on localhost. No production transport is activated.
    const local = new URL(route, baseURL);
    local.hostname = "localhost";
    const events: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "debug") events.push(message.text());
    });
    await page.goto(local.href);
    await expect
      .poll(() => events.filter((event) => event.includes("article_view")).length)
      .toBe(1);
    await page.evaluate(() =>
      document.addEventListener("click", (event) => event.preventDefault(), { capture: true }),
    );
    const brief = page.locator(`#${cta}`);
    await brief.getByRole("link", { name: "Join free →" }).click();
    await expect
      .poll(() => events.filter((event) => event.includes("article_join_click")).length)
      .toBe(1);
    const join = events.find((event) => event.includes("article_join_click"))!;
    expect(join).toContain(articleId);
    expect(join).toContain(articleType);
    const outbound = brief.getByRole("link", { name: "Subscribe free on Substack ↗" });
    await expect(outbound).toHaveAttribute(
      "href",
      "https://independentobserver.substack.com/subscribe?simple=true",
    );
    await outbound.click();
    await expect
      .poll(() => events.filter((event) => event.includes("email_signup_started")).length)
      .toBe(1);
    expect(events.find((event) => event.includes("email_signup_started"))).toContain(articleId);
    expect(events.some((event) => event.includes("email_signup_completed"))).toBe(false);
  });
}
