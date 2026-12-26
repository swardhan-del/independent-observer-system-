import { test, expect } from "@playwright/test";

test("home names the author and leads with a first-reading action", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("[data-featured-investigation]")).toHaveCount(4);
  await expect(page.locator("[data-featured-investigation] time")).toHaveCount(4);
  await expect(page.locator("[data-featured-investigation]").first()).toContainText(
    "Released article",
  );
  await expect(
    page.getByRole("link", { name: /Explore all 29 author paper pages/ }),
  ).toBeAttached();
  await expect(page.locator(".hero-author")).toHaveText("By Siddhartha Harsh Wardhan");
  await expect(page.locator(".hero-author a")).toHaveAttribute("href", "/about/");
  const choices = page.getByRole("navigation", { name: "Choose an investigation" });
  await expect(choices.getByRole("link")).toHaveCount(3);
  const action = page.getByRole("link", { name: "Choose your first read →", exact: true });
  await expect(action).toHaveAttribute("href", "/start/");
  const box = await action.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y + box!.height).toBeLessThan(844);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("reading filters combine with paper search and survive reload and history", async ({
  page,
}) => {
  await page.goto("/library/");
  await expect(page.locator("[data-released-card]:visible")).toHaveCount(5);
  const before = await page.evaluate(
    () =>
      document
        .querySelector("[data-released-reading]")!
        .compareDocumentPosition(document.querySelector("[data-library-paper-shelf]")!) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  );
  expect(before).toBeTruthy();
  const readingStatus = page.locator("[data-reading-status]");
  await expect(readingStatus).toHaveText("5 released articles");
  await page.getByRole("button", { name: "Under 5 minutes", exact: true }).click();
  await expect(readingStatus).toHaveText("4 of 5 released articles match");
  await expect(page.locator("[data-released-card]:visible")).toHaveCount(4);
  const times = await page
    .locator("[data-reading-minutes]:visible")
    .evaluateAll((nodes) => nodes.map((n) => Number(n.getAttribute("data-reading-minutes"))));
  expect(times.length).toBeGreaterThan(0);
  expect(times.every((n) => n < 5)).toBe(true);
  await page.getByRole("searchbox", { name: "Search papers", exact: true }).fill("deported");
  await expect(page.locator("[data-library-paper-card]:visible")).toHaveCount(1);
  await page.getByRole("button", { name: "Longer reads", exact: true }).click();
  await expect(page.locator("[data-library-paper-empty]")).toBeVisible();
  await page.reload();
  await expect(readingStatus).toHaveText("1 of 5 released articles match");
  await expect(page.getByRole("button", { name: "Longer reads", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("searchbox", { name: "Search papers", exact: true })).toHaveValue(
    "deported",
  );
  await page.getByRole("button", { name: "Listen", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-listening-card]:visible")).toHaveCount(4);
  await expect(page.locator("[data-released-reading]")).toBeHidden();
  await expect(page.locator(".library-research-shelf")).toBeHidden();
  await page.goBack();
  await expect(page.getByRole("button", { name: "Longer reads", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "All reads", exact: true }).click();
  await expect(page.locator("[data-library-paper-card]:visible")).toHaveCount(1);
});

test("the reading controls reserve their space before the filter script loads", async ({
  page,
}) => {
  let releaseScript!: () => void;
  const scriptGate = new Promise<void>((resolve) => {
    releaseScript = resolve;
  });
  await page.route(/\/_astro\/LibraryReadingDiscovery[^/]+\.js$/, async (route) => {
    await scriptGate;
    await route.continue();
  });

  try {
    await page.goto("/library/", { waitUntil: "commit" });
    const controls = page.locator("[data-reading-controls]");
    const shelf = page.locator("[data-released-reading]");
    await expect(controls).toBeVisible();
    await expect(controls).toHaveAttribute("inert", "");
    await expect(page.locator("[data-reading-status]")).toHaveText("5 released articles");
    await page.evaluate(() => document.fonts.ready);
    const before = await shelf.boundingBox();
    expect(before).not.toBeNull();

    releaseScript();
    await expect(controls).not.toHaveAttribute("inert", "");
    const after = await shelf.boundingBox();
    expect(after).not.toBeNull();
    expect(Math.abs(after!.y - before!.y)).toBeLessThan(1);
  } finally {
    releaseScript();
  }
});

test("all reading remains available without JavaScript and previews stay separate", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${baseURL}/library/`);
  await expect(page.locator("[data-reading-controls]")).toBeHidden();
  await expect(page.locator("[data-released-card]:visible")).toHaveCount(5);
  await expect(page.locator("[data-library-paper-card]:visible")).toHaveCount(29);
  await expect(page.locator("[data-released-reading]")).not.toContainText("Regrowing Humanity");
  await expect(page.locator(".library-background")).toContainText("Preview-only article");
  await page.locator("[data-listening-shelf] summary").click();
  await expect(page.locator("[data-listening-card]:visible")).toHaveCount(4);
  await context.close();
});

test("join foregrounds free signup and labels the sample honestly", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/join/");
  await expect(
    page.getByRole("link", { name: "Subscribe free on Substack ↗", exact: true }),
  ).toHaveAttribute("href", "https://independentobserver.substack.com/subscribe?simple=true");
  const signupBox = await page
    .getByRole("link", { name: "Subscribe free on Substack ↗", exact: true })
    .boundingBox();
  expect(signupBox).not.toBeNull();
  expect(signupBox!.y + signupBox!.height).toBeLessThan(844);
  await expect(page.getByText("An illustrative reading selection", { exact: false })).toBeVisible();
  const sample = page.getByRole("article", {
    name: "AI Is Making Workers More Productive. But Who Gets Richer?",
  });
  await expect(sample).toBeVisible();
  await expect(
    sample.getByRole("link", { name: "Read: The Last Human Workforce →", exact: true }),
  ).toHaveAttribute("href", "/research/the-last-human-workforce/");
  await expect(
    sample.getByRole("link", { name: "Source: Brynjolfsson, Li and Raymond (2025), Generative AI at Work" }),
  ).toHaveAttribute("href", "/research/the-last-human-workforce/#source-2");
  const related = sample.locator(".sample-brief-list li");
  await expect(related).toHaveCount(2);
  await expect(related.locator('a[href="/research/the-server-as-a-furnace/"]')).toHaveCount(1);
  await expect(related.locator('a[href="/research/factories-return-but-do-the-jobs/"]')).toHaveCount(1);
  await expect(
    sample.getByRole("link", { name: "Subscribe free to The Observer Brief on Substack ↗" }),
  ).toHaveAttribute("href", "https://independentobserver.substack.com/subscribe?simple=true");
});

test("feature links reach canonical articles with source-linked introductions", async ({
  page,
}) => {
  await page.goto("/");
  const links = await page
    .locator("[data-featured-investigation] h3 a")
    .evaluateAll((nodes) => nodes.map((node) => (node as HTMLAnchorElement).href));
  expect(new Set(links).size).toBe(4);
  for (const link of links) {
    await page.goto(link);
    await expect(page.locator(".article-status")).toHaveText("Published article");
    const intro = page.locator(".reader-introduction");
    await intro.getByText("Read a short introduction").click();
    const source = intro.getByRole("link").first();
    const anchor = await source.getAttribute("href");
    expect(anchor).toMatch(/^#source-\d+$/);
    await source.click();
    await expect(page.locator(anchor!)).toBeInViewport();
  }
});

test("home routes first-time readers to themes and keeps one working signup destination", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("navigation", { name: "Explore by topic" }).getByRole("link"),
  ).toHaveCount(5);
  const brief = page.locator("#follow-updates");
  await expect(brief.getByRole("link")).toHaveCount(1);
  await expect(brief.getByRole("link")).toHaveAttribute(
    "href",
    "https://independentobserver.substack.com/subscribe?simple=true",
  );
  await page
    .locator(".hero-actions")
    .getByRole("link", { name: "Choose your first read →", exact: true })
    .click();
  const choices = page.getByRole("navigation", { name: "Choose an investigation" });
  await expect(choices.locator("li")).toHaveCount(3);
  await expect(choices.locator("li").first()).toContainText("Released article");
  await expect(
    page.getByRole("heading", { name: "Find a subject you want to understand" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Science & innovation", exact: true }).click();
  await expect(page).toHaveURL(/\/topics\/science\/$/);
});
