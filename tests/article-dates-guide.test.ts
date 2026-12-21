import { articleSchemaProblems, buildArticleSchema } from "@/lib/article-schema";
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
const slug = "article-schema-guide";
const post = getBlogPost(slug)!;
let $: CheerioAPI;
beforeAll(async () => {
  const { content } = await compileMDX({ source: post.content, options: { mdxOptions: { remarkPlugins: [remarkGfm] } } });
  $ = load(renderToStaticMarkup(content));
});

describe("published Article date examples", () => {
  it("shows why a rebuild error survives both field checks", () => {
    const examples = $("pre code").toArray().map(el => $(el).text());
    expect(examples).toHaveLength(2);
    expect($("script")).toHaveLength(0);
    for (const raw of examples) {
      const report = checkPastedSchema(raw);
      expect(report).toEqual(checkSchema(`<script type="application/ld+json">${raw}</script>`));
      expect(report.entities).toMatchObject([{ type: "BlogPosting", rulesChecked: true, missingRequired: [] }]);
    }
    const [broken, fixed] = examples.map(raw => JSON.parse(raw));
    const build = "2026-12-02T08:00:00+05:00";
    expect(broken).toEqual({ ...fixed, datePublished: build, dateModified: build });
    expect(new Date(fixed.datePublished).toISOString()).toBe("2026-09-03T04:00:00.000Z");
    expect(new Date(fixed.dateModified).toISOString()).toBe("2026-10-11T09:30:00.000Z");
    const input = {
      type: "BlogPosting" as const, headline: fixed.headline, authorName: fixed.author.name,
      url: "https://example.com/pocket", datePublished: fixed.datePublished, dateModified: fixed.dateModified,
    };
    expect(articleSchemaProblems(input)).toEqual([]);
    expect(buildArticleSchema(input)).toMatchObject(fixed);
    expect(buildArticleSchema({ ...input, dateModified: undefined }).dateModified).toBe(input.datePublished);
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
