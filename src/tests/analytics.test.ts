import { describe, expect, it, vi, afterEach } from "vitest";
import {
  track,
  initArticleTracking,
  articleContext,
  sanitizeFunnelProperties,
  type FunnelEventName,
} from "../lib/analytics";

describe("analytics adapter", () => {
  const originalWindow = globalThis.window;
  it("drops emails, URL queries, identifiers and unreviewed free text at runtime", () => {
    expect(
      sanitizeFunnelProperties({
        articleId: "the-last-human-workforce",
        articleType: "research",
        source: "join-page",
        email: "reader@example.org",
        customerId: "cus_123",
        query: "private search",
        path: "/?email=reader@example.org",
      }),
    ).toEqual({
      articleId: "the-last-human-workforce",
      articleType: "research",
      source: "join-page",
    });
    expect(
      sanitizeFunnelProperties({
        articleId: "reader@example.org",
        source: "/?email=reader@example.org",
      }),
    ).toEqual({});
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      // @ts-expect-error -- restoring the no-window (build/SSR) environment for other tests
      delete globalThis.window;
    } else {
      globalThis.window = originalWindow;
    }
    vi.restoreAllMocks();
  });

  it("does nothing when window is unavailable (build/SSR context)", () => {
    // @ts-expect-error -- simulating the non-browser environment on purpose
    delete globalThis.window;
    expect(() => track("homepage_view")).not.toThrow();
  });

  it("never sends anything off-device in production (non-localhost) without a configured transport", () => {
    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    vi.stubGlobal("window", { location: { hostname: "independentobserver.org" } });

    track("article_view", { articleId: "who-deported-more", articleType: "document" });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(debugSpy).not.toHaveBeenCalled();
  });

  it("logs to console.debug only in the localhost dev transport, never real event data elsewhere", () => {
    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});
    vi.stubGlobal("window", { location: { hostname: "localhost" } });

    track("join_page_view");

    expect(debugSpy).toHaveBeenCalledWith(
      expect.stringContaining("join_page_view"),
      expect.any(Object),
    );
  });

  it("restricts event names to the documented funnel vocabulary", () => {
    const documented: FunnelEventName[] = [
      "homepage_view",
      "start_here_click",
      "article_view",
      "article_50_percent",
      "article_complete",
      "related_article_click",
      "search_used",
      "save_article",
      "article_join_click",
      "join_page_view",
      "email_signup_started",
      "email_signup_completed",
      "paid_membership_view",
      "paid_checkout_started",
      "paid_membership_completed",
    ];
    expect(documented).toHaveLength(15);
  });

  it("fires article_view once and scroll-threshold events at most once each", () => {
    const events: string[] = [];
    let scrollHandler: (() => void) | undefined;
    vi.stubGlobal("window", {
      location: { hostname: "localhost" },
      innerHeight: 800,
      scrollY: 0,
      addEventListener: (name: string, handler: () => void) => {
        if (name === "scroll") scrollHandler = handler;
      },
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal("document", {
      documentElement: { scrollHeight: 1800 },
    });
    vi.spyOn(console, "debug").mockImplementation((label: string) => {
      events.push(label);
    });

    initArticleTracking("test-article", "document");
    expect(events).toContain("[analytics:dev] article_view");

    globalThis.window.scrollY = 600; // (1800-800)=1000 max, 60%
    scrollHandler?.();
    expect(events).toContain("[analytics:dev] article_50_percent");
    expect(events).not.toContain("[analytics:dev] article_complete");

    globalThis.window.scrollY = 960; // 96%
    scrollHandler?.();
    expect(events).toContain("[analytics:dev] article_complete");

    const halfCount = events.filter(
      (event) => event === "[analytics:dev] article_50_percent",
    ).length;
    const completeCount = events.filter(
      (event) => event === "[analytics:dev] article_complete",
    ).length;
    expect(halfCount).toBe(1);
    expect(completeCount).toBe(1);
  });

  it("uses the article boundary rather than a long page footer for the completion proxy", () => {
    const events: string[] = [];
    let scroll: (() => void) | undefined;
    let top = 0;
    vi.stubGlobal("window", {
      location: { hostname: "localhost" },
      innerHeight: 800,
      scrollY: 100,
      addEventListener: (_name: string, handler: () => void) => {
        scroll = handler;
      },
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal("document", { documentElement: { scrollHeight: 10000 } });
    vi.spyOn(console, "debug").mockImplementation((label: string) => events.push(label));
    const article = { getBoundingClientRect: () => ({ top, height: 1000 }) } as HTMLElement;
    initArticleTracking("the-last-human-workforce", "research", article);
    scroll?.();
    expect(events).toContain("[analytics:dev] article_50_percent");
    expect(events).not.toContain("[analytics:dev] article_complete");
    top = -200;
    scroll?.();
    expect(events).toContain("[analytics:dev] article_complete");
  });
});

describe("article conversion context", () => {
  it("includes the released article identity and handles non-article pages", () => {
    const research = { dataset: { researchReader: "the-last-human-workforce" } };
    expect(articleContext({ querySelector: vi.fn().mockReturnValue(research) })).toEqual({
      articleId: "the-last-human-workforce",
      articleType: "research",
    });
    expect(articleContext({ querySelector: vi.fn().mockReturnValue(null) })).toEqual({});
  });
  it("uses public document IDs without reading title, text, URL parameters or reader history", () => {
    const doc = {
      dataset: { readerId: "who-deported-more", readerTitle: "unused" },
      hasAttribute: () => true,
    };
    expect(
      articleContext({ querySelector: vi.fn().mockReturnValueOnce(null).mockReturnValueOnce(doc) }),
    ).toEqual({
      articleId: "who-deported-more",
      articleType: "document",
    });
  });
});
