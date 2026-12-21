import { beforeAll, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { load, type CheerioAPI } from "cheerio";
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { getBlogPost } from "@/lib/blog";
import { checkSchema } from "@/lib/schema-check";
import { checkPastedSchema } from "@/lib/schema-paste";
import sitemap from "@/app/sitemap";
vi.mock("@/app/components/SiteHeader", () => ({ default: () => null }));
vi.mock("@/app/components/SiteFooter", () => ({ default: () => null }));
vi.mock("@/app/components/ServiceCta", () => ({ default: () => null }));
import { generateMetadata } from "@/app/blog/[slug]/page";
const slug = "how-to-check-schema-markup";
const post = getBlogPost(slug)!;
let $: CheerioAPI;
beforeAll(async () => {
  const { content } = await compileMDX({ source: post.content, options: { mdxOptions: { remarkPlugins: [remarkGfm] } } });
  $ = load(renderToStaticMarkup(content));
});
describe("published schema repair guide", () => {
  it("renders inert code with real source locations and demonstrates a truthful checklist repair", () => {
    expect($("script")).toHaveLength(0);
    const examples = $("pre code").toArray().map(el => $(el).text().trim());
    expect(examples).toHaveLength(2);
    const [code, fixed] = examples;
    const asPage = (json: string) => checkSchema(`<script type="application/ld+json">${json}</script>`);
    const result = checkPastedSchema(code);
    expect(result).toEqual(asPage(code));
    expect(result.entities).toMatchObject([
      { type: "Organization", rulesChecked: true, source: { block: 1, pointer: "/@graph/0" }, missingRequired: ["url"] },
      { type: "WebPage", rulesChecked: true, source: { block: 1, pointer: "/@graph/1" }, missingRequired: [] },
    ]);
    const graph = JSON.parse(code);
    expect(graph['@graph'][1].publisher['@id']).toBe(graph['@graph'][0]['@id']);
    graph['@graph'][0].url = 'https://example.com/';
    expect(JSON.parse(fixed)).toEqual(graph);
    const repaired = checkPastedSchema(fixed);
    expect(repaired).toEqual(asPage(fixed));
    expect(repaired.entities[0].missingRequired).toEqual([]);
    expect(repaired.entities[1]).toEqual(result.entities[1]);
    const text = $("body").text();
    for (const fact of ['Harbor Workshop', 'Workshop contact', 'https://example.com/', 'block 1, /@graph/0', 'fictional', 'not a source-code line number', 'does not resolve linked definitions']) expect(text).toContain(fact);
  });
  it("aligns visible and structured FAQ answers and distinguishes coverage, vocabulary and retired Google features", () => {
    for (const faq of post.faqs!) {
      const heading = $('h3').filter((_, el) => $(el).text() === faq.question);
      expect(heading).toHaveLength(1);
      expect(heading.next('p').text()).toBe(faq.answer);
    }
    const text = $('body').text();
    for (const limit of ['not every nested entity', 'FAQ question/answer checks are a specific exception', 'A passing Organization does not validate a Recipe', 'May 7, 2026', 'not the current eligibility rule', 'does not restore']) expect(text).toContain(limit);
    for (const href of ['/tools/schema-checker', '/tools/faq-schema-validator', '/#scanner', '/sample-report', '/pricing', '/services/aeo-geo-implementation', '/blog/json-ld-vs-microdata', 'https://validator.schema.org/', 'https://schema.org/docs/validator.html', 'https://developers.google.com/search/updates#may-2026']) expect($(`a[href="${href}"]`).length).toBeGreaterThan(0);
  });
  it("preserves publication/title/canonical and records the substantive revision in the sitemap", async () => {
    expect(post.date.slice(0,10)).toBe('2026-11-16');
    expect(post.updated?.slice(0,10)).toBe('2026-12-21');
    expect(post.author).toBe('AEOCheck Team');
    expect(post.title).toBe('How to Check Schema Markup on Any Website (JSON-LD Guide)');
    const metadata = await generateMetadata({ params: Promise.resolve({ slug }) });
    expect(metadata.alternates?.canonical).toBe(`https://www.aeocheck.co/blog/${slug}`);
    const entry = (await sitemap()).find(entry => entry.url.endsWith(`/blog/${slug}`));
    expect(new Date(entry!.lastModified!).toISOString().slice(0,10)).toBe('2026-12-21');
  });
});
