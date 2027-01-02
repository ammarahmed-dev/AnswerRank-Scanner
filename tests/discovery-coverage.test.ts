import { afterEach, describe, expect, it, vi } from "vitest";
const { safeFetch } = vi.hoisted(() => ({ safeFetch: vi.fn() }));
vi.mock("@/lib/url-safety", () => ({ safeFetch }));
import { discoverPages } from "@/lib/page-discovery";
afterEach(() => vi.clearAllMocks());

function site(pages: Record<string, string>) {
  safeFetch.mockImplementation(async (url: string) => {
    const body = pages[url];
    const type = url.endsWith(".xml") ? "application/xml" : "text/html";
    return { response: new Response(body ?? "", { status: body === undefined ? 404 : 200, headers: { "content-type": type } }), finalUrl: url };
  });
}
const links = (...hrefs: string[]) => hrefs.map((href) => `<a href="${href}">x</a>`).join("");
const locs = (root: string, ...urls: string[]) => `<${root}>${urls.map((u) => `<sitemap><loc>${u}</loc></sitemap>`).join("")}</${root}>`;

describe("page discovery coverage", () => {
  it("follows links to the www form of the entered domain", async () => {
    site({ "https://example.test/": links("https://www.example.test/pricing", "https://other.test/x") });
    expect((await discoverPages("https://example.test", 10)).urls).toEqual(["https://example.test/", "https://www.example.test/pricing"]);
  });

  it("reads the child sitemaps of a sitemap index", async () => {
    site({
      "https://example.test/": "<p>no links</p>",
      "https://example.test/sitemap.xml": locs("sitemapindex", "https://example.test/pages.xml", "https://example.test/posts.xml"),
      "https://example.test/pages.xml": locs("urlset", "https://example.test/about"),
      "https://example.test/posts.xml": locs("urlset", "https://example.test/blog/one"),
    });
    expect((await discoverPages("https://example.test", 10)).urls).toEqual(["https://example.test/", "https://example.test/about", "https://example.test/blog/one"]);
  });

  it("does not treat short section names as languages", async () => {
    site({ "https://example.test/": links("/ai", "/vs/other", "/other", "/fr", "/fr/other") });
    expect((await discoverPages("https://example.test", 10)).urls).toEqual([
      "https://example.test/", "https://example.test/ai", "https://example.test/vs/other", "https://example.test/other",
    ]);
  });

  it("stops crawling once it has more than enough pages", async () => {
    const many = Array.from({ length: 40 }, (_, i) => `/p${i}`);
    site({ "https://example.test/": links(...many), ...Object.fromEntries(many.map((p) => [`https://example.test${p}`, "<p></p>"])) });
    expect((await discoverPages("https://example.test", 5)).urls).toHaveLength(5);
    expect(safeFetch.mock.calls.length).toBeLessThanOrEqual(6);
  });
});
