import { beforeAll, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { load, type CheerioAPI } from "cheerio";
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { getBlogPost } from "@/lib/blog";

import sitemap from "@/app/sitemap";
vi.mock("@/app/components/SiteHeader", () => ({ default: () => null }));
vi.mock("@/app/components/SiteFooter", () => ({ default: () => null }));
vi.mock("@/app/components/ServiceCta", () => ({ default: () => null }));
import { generateMetadata } from "@/app/blog/[slug]/page";
const slug = "javascript-rendering-ai-crawlers";
const post = getBlogPost(slug)!;
let $: CheerioAPI;
beforeAll(async () => {
  const { content } = await compileMDX({ source: post.content, options: { mdxOptions: { remarkPlugins: [remarkGfm] } } });
  $ = load(renderToStaticMarkup(content));
});

describe("FAQ rendering guide", () => {
  it("keeps the fixture inert and distinguishes panel text from script text", () => {
    const examples = $("pre code").toArray().map(el => $(el).text());
    expect(examples).toHaveLength(3);
    expect($("script, details")).toHaveLength(0);
    const original = load(examples[0]);
    const sentence = "Collect at the east desk.";
    expect(original("script").text()).toContain(sentence);
    expect(original("details p").toArray().map(el => original(el).text())).toEqual(["", "", sentence]);
    expect(load(examples[2])("#click p").text()).toBe(sentence);
    expect($("tbody tr")).toHaveLength(3);
    expect(post.date).toBe("2026-12-28");
    expect(post.description.length).toBeLessThanOrEqual(155);
    expect(post.author).toBe("AEOCheck Team");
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
