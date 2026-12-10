import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { describe, expect, it, vi } from "vitest";
vi.mock("@/app/components/SiteHeader", () => ({ default: () => null }));
vi.mock("@/app/components/SiteFooter", () => ({ default: () => null }));
vi.mock("@/app/components/ServiceCta", () => ({ default: () => null }));
vi.mock("@/app/tools/schema-checker/SchemaChecker", () => ({ default: () => null }));
import Tools from "@/app/tools/page";
import Schema, { metadata as schemaMetadata } from "@/app/tools/schema-checker/page";
import Faq, { metadata as faqMetadata } from "@/app/tools/faq-schema-validator/page";

describe("existing Schema Toolkit discovery", () => {
  it("publishes a server-rendered task path to existing tools, repair examples and broader validation", () => {
    const $ = load(renderToStaticMarkup(createElement(Tools)));
    const toolkit = $("#schema-toolkit");
    expect(toolkit.attr("aria-labelledby")).toBe("schema-toolkit-heading");
    expect(toolkit.find("ol > li")).toHaveLength(3);
    for (const href of ["/tools/schema-checker", "/tools/faq-schema-validator", "/tools/schema-checker#schema-repair-examples", "/tools/faq-schema-generator", "/tools/article-schema-generator", "/tools/organization-schema-generator", "/blog/how-to-check-schema-markup", "https://validator.schema.org/"]) {
      expect(toolkit.find(`a[href="${href}"]`).length).toBeGreaterThan(0);
    }
    expect(toolkit.text()).toContain("Unsupported types are unassessed");
    expect(toolkit.text()).toContain("without uploading or storing");
    expect($('a.tools-card[href="/tools/schema-checker"]').text()).not.toContain("required properties");
  });
  it("keeps canonical task identities and makes metadata match the shipped local workflow", () => {
    for (const [Page, metadata, path, title] of [
      [Schema, schemaMetadata, "/tools/schema-checker", "Free Schema Markup Checker (JSON-LD) | AEOCheck"],
      [Faq, faqMetadata, "/tools/faq-schema-validator", "Free FAQ Schema Checker & Validator | AEOCheck"],
    ] as const) {
      expect(metadata.title).toBe(title);
      expect(metadata.alternates?.canonical).toBe(`https://www.aeocheck.co${path}`);
      expect(metadata.description).toMatch(/URL.*paste.*locally/);
      expect(metadata.openGraph?.description).toBe(metadata.description);
      expect(metadata.twitter?.description).toBe(metadata.description);
      const $ = load(renderToStaticMarkup(createElement(Page)));
      expect($('a[href="/tools#schema-toolkit"]')).toHaveLength(1);
      expect($('script[type="application/ld+json"]')).toHaveLength(1);
      const app = JSON.parse($('script[type="application/ld+json"]').text())[0];
      expect(app.url).toBe(metadata.alternates?.canonical);
      expect(app.description).toMatch(/URL.*paste.*locally/);
      expect(app.description).toContain("selected");
    }
  });
});
