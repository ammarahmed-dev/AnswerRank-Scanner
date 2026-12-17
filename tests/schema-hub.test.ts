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
const slug = "schema-for-ai-search";
const post = getBlogPost(slug)!;
let $: CheerioAPI;
beforeAll(async () => {
  const { content } = await compileMDX({ source: post.content, options: { mdxOptions: { remarkPlugins: [remarkGfm] } } });
  $ = load(renderToStaticMarkup(content));
});

describe("schema hub", () => {
  it("demonstrates a byline correction a presence check cannot distinguish", () => {
    expect($("script")).toHaveLength(0);
    const examples = $("pre code").toArray().map(el => JSON.parse($(el).text()));
    expect(examples).toHaveLength(2);
    const [before, after] = examples;
    expect(before.author).toEqual(before.publisher);
    expect(after).toEqual({ ...before, author: { "@type": "Person", name: "Mina Shah" } });
    for (const item of examples) {
      const report = checkSchema(`<script type="application/ld+json">${JSON.stringify(item)}</script>`);
      expect(report.entities).toMatchObject([{ type: "Article", rulesChecked: true, missingRequired: [] }]);
    }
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
