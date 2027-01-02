import { describe, expect, it } from "vitest";
import { parseHtmlToScrapedData } from "@/lib/scrape";
import { runDeterministicChecks } from "@/lib/score-engine";

const page = (head: string, body = "<p>Hello there.</p>") => `<html><head><title>T</title>${head}</head><body>${body}</body></html>`;
const ld = (value: unknown) => `<script type="application/ld+json">${JSON.stringify(value)}</script>`;
const parse = (html: string) => parseHtmlToScrapedData(html, "https://example.test/post");

describe("structured data", () => {
  it("reads dates from nodes inside @graph", () => {
    const data = parse(page(ld({ "@context": "https://schema.org", "@graph": [{ "@type": "WebPage", datePublished: "2026-01-02", dateModified: "2026-03-04" }] })));
    expect(data.datePublished).toBe("2026-01-02");
    expect(data.dateModified).toBe("2026-03-04");
  });

  it("reads types from @graph inside a top-level array", () => {
    expect(parse(page(ld([{ "@graph": [{ "@type": "FAQPage" }] }]))).schemaTypes).toContain("FAQPage");
  });

  it("counts an author declared on an article as attribution", () => {
    const data = parse(page(ld({ "@type": "Article", author: { "@type": "Person", name: "A Writer" } })));
    expect(data.hasAuthor).toBe(true);
  });

  it("does not report an unreadable date as content that is NaN months old", () => {
    const data = parse(page('<meta property="article:published_time" content="last Tuesday">'));
    const freshness = runDeterministicChecks(data).find((check) => check.id === "eeat_freshness")!;
    expect(freshness.detail).not.toMatch(/NaN/);
    expect(freshness.status).toBe("warn");
  });
});

describe("boilerplate removal", () => {
  it("stays fast on a page full of unclosed tags", () => {
    const html = page("", "<p>Real words stay here.</p>" + "<header x ".repeat(12_000));
    const started = performance.now();
    parse(html);
    expect(performance.now() - started).toBeLessThan(2_000);
  });

  it("still drops navigation, footer, header, script and style text", () => {
    const data = parse(page("", "<HEADER>Top</HEADER><nav class='a'>Menu</nav><p>Kept text.</p><style>.x{}</style><script>var a='<p>no</p>'</script><footer>Bottom</footer><navigation>Also kept.</navigation>"));
    expect(data.bodyText).toBe("Kept text. Also kept.");
  });
});
