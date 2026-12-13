import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { checkPastedSchema } from "@/lib/schema-paste";
import SchemaRepairHelp from "@/app/tools/schema-checker/SchemaRepairHelp";

function render(code: string, focus: "faq" | "all" = "all") {
  return renderToStaticMarkup(createElement(SchemaRepairHelp, { result: checkPastedSchema(code), focus }));
}

describe("URL result assistance", () => {
  it("explains repair and retest without transferring input", () => {
    const html = render('{"@type":"Organization","name":"private-marker"}');
    expect(html).toContain("test a second page");
    expect(html).toContain('href="/services/aeo-geo-implementation#scope"');
    expect(html).toContain('referrerPolicy="no-referrer"');
    expect(html).not.toContain("private-marker");
  });
  it("keeps unrelated missing fields out of FAQ advice", () => {
    expect(render('{"@type":"Organization"}', "faq")).toBe("");
    expect(render('{"@type":"FAQPage","mainEntity":[]}', "faq")).toContain("visible FAQ");
  });
  it("prioritizes malformed blocks without assuming their type", () => {
    expect(render('{"@type":}', "faq")).toContain("invalid block");
  });
  it.each(['{}','{"@type":"Recipe"}','{"@type":"Organization","name":"Shop","url":"https://example.com"}'])("omits repair pitches for %s", code => {
    expect(render(code)).toBe("");
  });
});
