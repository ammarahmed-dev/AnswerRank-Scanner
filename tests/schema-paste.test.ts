import { describe, expect, it, vi } from "vitest";
import { checkPastedSchema } from "@/lib/schema-paste";
import { checkSchema } from "@/lib/schema-check";

describe("local pasted JSON-LD", () => {
  it("locates missing fields, preserves neighbors and retests a repaired graph", () => {
    const graph = { "@context": "https://schema.org", "@graph": [
      { "@type": "Organization", name: "Example" },
      { "@type": "Recipe", name: "Unassessed" },
    ] };
    const before = checkPastedSchema(JSON.stringify(graph));
    expect(before.entities[0]).toMatchObject({ source: { block: 1, pointer: "/@graph/0" }, missingRequired: ["url"] });
    expect(before.entities[1]).toMatchObject({ rulesChecked: false, missingRequired: [] });
    Object.assign(graph["@graph"][0], { url: "https://example.com" });
    const after = checkPastedSchema(JSON.stringify(graph));
    expect(after.entities[0].missingRequired).toEqual([]);
    expect(after.entities[1]).toEqual(before.entities[1]);
  });
  it("uses the same field semantics for arrays, aliases, FAQ and prototype-named types", () => {
    const raw = JSON.stringify([{ "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: "Q", acceptedAnswer: { "@type": "Answer" } }] }, { "@type": "constructor" }, { "@type": "BlogPosting", headline: "Example" }]);
    const local = checkPastedSchema(raw);
    expect(local).toEqual(checkSchema(`<script type="application/ld+json">${raw}</script>`));
    expect(local.entities[0].missingRequired.join(" ")).toContain("text");
    expect(local.entities[1].rulesChecked).toBe(false);
  });
  it("reports invalid syntax without executing or fetching values", () => {
    const fetch = vi.fn(() => { throw new Error("unexpected network"); });
    vi.stubGlobal("fetch", fetch);
    try {
      expect(checkPastedSchema('{"@type":"Organization",}').blocks[0].valid).toBe(false);
      const result = checkPastedSchema(JSON.stringify({ "@context": "https://context.example.invalid/private", "@type": "Organization", name: "</script><script>alert(1)</script>", url: "https://example.com" }));
      expect(result.entities[0].missingRequired).toEqual([]);
      expect(fetch).not.toHaveBeenCalled();
    } finally { vi.unstubAllGlobals(); }
  });
  it.each(["", "  ", "null", "1", '"Organization"', "true", '<script type="application/ld+json">{}</script>', "<img src=https://example.com>"])("rejects non-object or HTML input: %s", raw => {
    expect(() => checkPastedSchema(raw)).toThrow();
  });
  it("bounds size, nesting and node count while preserving normal empty containers", () => {
    expect(() => checkPastedSchema(" ".repeat(100_001))).toThrow(/100,000/);
    expect(() => checkPastedSchema("[".repeat(66) + "{}" + "]".repeat(66))).toThrow(/64/);
    expect(() => checkPastedSchema(JSON.stringify(Array(2_001).fill(0)))).toThrow(/2,000/);
    expect(checkPastedSchema("{}").blocks[0].valid).toBe(true);
    expect(checkPastedSchema("[]").entities).toEqual([]);
  });
});
