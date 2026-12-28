import { checkPastedSchema } from "@/lib/schema-paste";
import { compareFaqChecks } from "@/lib/faq-retest";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { load, type CheerioAPI } from "cheerio";
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { getBlogPost } from "@/lib/blog";
import { checkSchema } from "@/lib/schema-check";
import sitemap from "@/app/sitemap";
vi.mock("@/app/components/SiteHeader", () => ({ default: () => null }));
vi.mock("@/app/components/SiteFooter", () => ({ default: () => null }));
vi.mock("@/app/components/ServiceCta", () => ({ default: () => null }));
import { generateMetadata } from "@/app/blog/[slug]/page";
const slug = "faq-schema-ai-search";
const post = getBlogPost(slug)!;
let $: CheerioAPI;
beforeAll(async () => {
  const { content } = await compileMDX({ source: post.content, options: { mdxOptions: { remarkPlugins: [remarkGfm] } } });
  $ = load(renderToStaticMarkup(content));
});

describe("FAQ schema guide", () => {
  it("reproduces conflicting answers and the blank control in both modes", () => {
    expect($("script")).toHaveLength(0);
    const blocks = $("pre code").toArray().map(el => $(el).text());
    expect(blocks).toHaveLength(2);
    const [current, stale] = blocks;
    expect(current).toContain("4 pm on Friday");
    expect(stale).toBe(current.replace("4 pm", "6 pm"));
    const blank = stale.replace("Collect your rental by 6 pm on Friday.", "");
    const page = (...items: string[]) => ({
      url: "https://example.invalid/",
      destinationChanged: false,
      ...checkSchema(items.map(item => `<script type="application/ld+json">${item}</script>`).join("")),
    });
    for (const item of [current, stale, blank]) {
      const result = checkPastedSchema(item);
      expect(result.entities).toEqual(page(item).entities);
      expect(result.entities[0].missingRequired).toEqual(
        item === blank ? [expect.stringContaining("Question 1: check answer text")] : [],
      );
    }
    const before = page(current, stale);
    const comparison = compareFaqChecks(before, page(current));
    expect(comparison).toMatchObject({ before: { found: 2, flagged: 0 }, after: { found: 1, flagged: 0 } });
    expect(compareFaqChecks(before, page(stale))).toEqual(comparison);
  });
  it("offers the free check before optional implementation", () => {
    const links = $("a").toArray().map(el => $(el).attr("href"));
    expect(links).toContain("/tools/faq-schema-validator");
    expect(links.indexOf("/services/aeo-geo-implementation")).toBeGreaterThan(links.indexOf("/tools/faq-schema-validator"));
  });
  it("keeps FAQ answers, canonical, and discovery in sync", async () => {
    expect(post.faqs).toHaveLength(3);
    for (const faq of post.faqs!) {
      expect($("h3").filter((_, el) => $(el).text() === faq.question).next("p").text()).toBe(faq.answer);
    }
    const url = "https://www.aeocheck.co/blog/" + slug;
    expect((await generateMetadata({ params: Promise.resolve({ slug }) })).alternates?.canonical).toBe(url);
    expect((await sitemap()).some(entry => entry.url === url)).toBe(true);
  });
});
