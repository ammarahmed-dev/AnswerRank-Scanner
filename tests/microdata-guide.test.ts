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
const slug = "json-ld-vs-microdata";
const post = getBlogPost(slug)!;
let $: CheerioAPI;
beforeAll(async () => {
  const { content } = await compileMDX({ source: post.content, options: { mdxOptions: { remarkPlugins: [remarkGfm] } } });
  $ = load(renderToStaticMarkup(content));
});

describe("JSON-LD vs Microdata guide", () => {
  it("moves the link into scope without adding JSON-LD or changing the destination", () => {
    expect($("script, [itemscope], [itemprop]")).toHaveLength(0);
    const examples = $("pre code").toArray().map(el => $(el).text());
    expect(examples).toHaveLength(3);
    for (const [index, html] of examples.slice(0, 2).entries()) {
      const fragment = load(html);
      const item = fragment('[itemscope][itemtype="https://schema.org/Organization"]');
      expect(item.find('[itemprop="name"]').text()).toBe("Cedar Press");
      expect(fragment('[itemprop="url"]').attr("href")).toBe("https://cedar.example/");
      expect(item.find('[itemprop="url"]')).toHaveLength(index);
      expect(fragment("[itemref]")).toHaveLength(0);
      expect(checkSchema(html).blocks).toHaveLength(0);
    }
  });

  it("flags the deleted URL but cannot detect the stale destination", () => {
    const raw = $("pre code").last().text();
    const item = JSON.parse(raw);
    expect(item).toMatchObject({ "@type": "Organization", name: "Cedar Press", url: "https://cedar.example/" });
    const check = (json: string) => checkPastedSchema(json).entities[0].missingRequired;
    expect(check(raw)).toEqual([]);
    expect(check(raw.replace("cedar.example", "old.example"))).toEqual([]);
    delete item.url;
    expect(check(JSON.stringify(item))).toEqual(["url"]);
    expect($('a[href="/tools/schema-checker"]')).toHaveLength(1);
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
