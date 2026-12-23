import { checkPastedSchema } from "@/lib/schema-paste";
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
const slug = "breadcrumb-schema";
const post = getBlogPost(slug)!;
let $: CheerioAPI;
beforeAll(async () => {
  const { content } = await compileMDX({ source: post.content, options: { mdxOptions: { remarkPlugins: [remarkGfm] } } });
  $ = load(renderToStaticMarkup(content));
});

describe("published breadcrumb repair", () => {
  it("finds a stale parent that survives both field checks", () => {
    const examples = $("pre code").toArray().map(el => $(el).text());
    expect(examples).toHaveLength(2);
    expect($("script")).toHaveLength(0);
    for (const raw of examples) {
      const report = checkPastedSchema(raw);
      expect(report).toEqual(checkSchema(`<script type="application/ld+json">${raw}</script>`));
      expect(report.entities).toMatchObject([{ type: "BreadcrumbList", rulesChecked: true, missingRequired: [] }]);
    }
    const [broken, fixed] = examples.map(raw => JSON.parse(raw));
    const reports = "https://example.com/help/reports";
    const billing = "https://example.com/help/billing";
    expect(broken.itemListElement[1]).toMatchObject({ position: 2, name: "Reports", item: billing });
    broken.itemListElement[1].item = reports;
    expect(broken).toEqual(fixed);
    expect(fixed.itemListElement[2]).not.toHaveProperty("item");
    const expected = $("table").first().find("tbody tr").toArray().map(row =>
      new URL($(row).find("td").last().text(), "https://example.com").href);
    expect(expected).toEqual([reports, billing]);
    const matches = (links: string[]) => links.map((link, i) => link === expected[i]);
    expect(matches([billing, billing])).toEqual([false, true]);
    expect(matches([reports, reports])).toEqual([true, false]);
    expect(matches([fixed.itemListElement[1].item, billing])).toEqual([true, true]);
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
