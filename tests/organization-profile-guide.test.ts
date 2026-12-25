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
const slug = "organization-schema-entity";
const post = getBlogPost(slug)!;
let $: CheerioAPI;
beforeAll(async () => {
  const { content } = await compileMDX({ source: post.content, options: { mdxOptions: { remarkPlugins: [remarkGfm] } } });
  $ = load(renderToStaticMarkup(content));
});

describe("Organization profile repair", () => {
  it("shows why removing an inaccurate profile adds a recommendation", () => {
    const examples = $("pre code").toArray().map(el => $(el).text());
    expect(examples).toHaveLength(2);
    expect($("script")).toHaveLength(0);
    const reports = examples.map(raw => {
      const report = checkPastedSchema(raw);
      expect(report).toEqual(checkSchema(`<script type="application/ld+json">${raw}</script>`));
      expect(report.entities).toHaveLength(1);
      expect(report.entities[0]).toMatchObject({ type: "Organization", rulesChecked: true, missingRequired: [] });
      return report.entities[0].missingRecommended;
    });
    expect(reports[0]).not.toContain("sameAs");
    expect(reports[1].sort()).toEqual([...reports[0], "sameAs"].sort());
  });

  it("removes the fallback without stripping the group profile or leaking edits", () => {
    const [broken, fixed] = $("pre code").toArray().map(el => JSON.parse($(el).text()));
    const group = { "@type": "Organization", name: "Cedar Group", url: "https://example.com/" };
    const groupProfile = "https://example.org/cedar";
    const company = { "@context": "https://schema.org", "@type": "Organization", name: "Reed Maps", url: "https://example.com/reed/" };
    const render = (profile?: string) => ({
      ...company, ...(profile ? { sameAs: [profile] } : {}), parentOrganization: group,
    });
    expect(broken).toEqual({ ...company, sameAs: [groupProfile] });
    expect(fixed).toEqual(render());
    const expected = $("tbody tr").toArray().map(row => $(row).find("td").last().text());
    expect(expected).toEqual(["Omit", groupProfile]);
    const profiles = (record: { sameAs?: string[] }) => [record.sameAs?.[0] ?? "Omit", groupProfile];
    expect(profiles(broken)).not.toEqual(expected);
    expect(profiles(fixed)).toEqual(expected);
    expect(profiles(render("https://example.org/reed"))).toEqual(["https://example.org/reed", groupProfile]);
    expect(profiles(render(""))).toEqual(expected);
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
