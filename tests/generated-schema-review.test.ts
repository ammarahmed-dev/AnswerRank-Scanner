import { createElement } from "react";
import { load } from "cheerio";
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import SchemaChecker from "@/app/tools/schema-checker/SchemaChecker";
import { buildOrgSchema, orgSchemaScriptTag } from "@/lib/org-schema";
import { buildArticleSchema, articleSchemaScriptTag } from "@/lib/article-schema";
import { buildFaqSchema, faqSchemaScriptTag } from "@/lib/faq-schema";
import { jsonLdString } from "@/lib/jsonld";
import { checkPastedSchema } from "@/lib/schema-paste";

const org = { name: "Example </script><img src=x>", url: "https://example.com", includeWebSite: true };
const article = { type: "BlogPosting" as const, headline: "An original example", url: "https://example.com/post", datePublished: "2026-12-02", authorName: "Example author" };
const faq = [{ question: "How do I test?", answer: "Edit the draft, check it locally, publish it and test the page URL." }, { question: "Incomplete?", answer: "" }];

describe("generated JSON-LD review handoff", () => {
  it.each([
    ["organization", buildOrgSchema(org), orgSchemaScriptTag(org), ["Organization", "WebSite"]],
    ["article", buildArticleSchema(article), articleSchemaScriptTag(article), ["BlogPosting"]],
    ["faq", buildFaqSchema(faq), faqSchemaScriptTag(faq), ["FAQPage"]],
  ] as const)("reviews the same %s data as the original HTML export", (_name, data, script, types) => {
    const json = jsonLdString(data);
    expect(script).toBe(`<script type="application/ld+json">\n${json}\n</script>`);
    const checked = checkPastedSchema(json);
    expect(checked.types).toEqual(types);
    expect(checked.blocks[0].valid).toBe(true);
    expect(checked.entities.every(entity => entity.missingRequired.length === 0)).toBe(true);
  });
  it("renders seeded code inertly, without automatic checking or a URL submission form", () => {
    const markup = renderToStaticMarkup(createElement(SchemaChecker, { localOnly: true, initialCode: jsonLdString(buildOrgSchema(org)) }));
    expect(markup).toContain("Check pasted JSON-LD");
    expect(markup).not.toContain('aria-label="Page URL"');
    expect(markup).not.toContain('aria-label="Schema input method"');
    expect(markup).not.toContain('<img src=x>');
    expect(load(markup)("textarea").text()).toBe(jsonLdString(buildOrgSchema(org)));
    expect(markup).not.toContain('class="llms-tool-result"');
  });
});
