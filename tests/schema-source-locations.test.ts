import { describe, expect, it, vi } from "vitest";
import { checkSchema } from "@/lib/schema-check";
vi.mock("@/lib/auth-server", () => ({ getAuthContext: vi.fn().mockResolvedValue({ user: null, plan: "free" }) }));
vi.mock("@/lib/usage-limits", () => ({ reserveUsage: vi.fn().mockResolvedValue({ allowed: true, reserved: true }), commitUsage: vi.fn(), releaseUsage: vi.fn(), getClientKey: () => "fixture" }));
vi.mock("@/lib/scrape", async (original) => ({ ...await original<typeof import("@/lib/scrape")>(), fetchHtmlPage: vi.fn() }));
vi.mock("@/lib/url-safety", async (original) => ({ ...await original<typeof import("@/lib/url-safety")>(), assertPublicUrl: vi.fn().mockResolvedValue(undefined) }));
const script = (value: unknown) => `<script type="application/ld+json">${JSON.stringify(value)}</script>`;
const org = { "@type": "Organization", name: "Example", url: "https://example.invalid" };
function resolve(value: unknown, pointer: string): unknown {
  return pointer.split("/").slice(1).reduce<unknown>((node, token) => (node as Record<string, unknown>)[token], value);
}
describe("schema finding source locations", () => {
  it("identifies the root in each JSON-LD script without counting unrelated scripts", () => {
    const result = checkSchema(`<script>window.test = true;</script>${script(org)}${script({ ...org, name: "Second" })}`);
    expect(result.entities.map(e => e.source)).toEqual([{ block: 1, pointer: "" }, { block: 2, pointer: "" }]);
  });
  it("resolves every returned declaration to its original array/@graph node, preserving order and multi-types", () => {
    const value = [{ "@type": "WebPage", name: "Page", "@graph": [org, { "@type": ["Recipe", "Product"], name: "Item" }] }, org];
    const result = checkSchema(script(value));
    expect(result.entities.map(e => [e.type, e.source?.pointer])).toEqual([
      ["Organization", "/0/@graph/0"], ["Recipe", "/0/@graph/1"], ["Product", "/0/@graph/1"], ["WebPage", "/0"], ["Organization", "/1"],
    ]);
    for (const entity of result.entities) {
      expect(entity.source?.block).toBe(1);
      const node = resolve(value, entity.source!.pointer!) as Record<string, unknown>;
      expect([node["@type"]].flat()).toContain(entity.type);
    }
  });
  it("retains original block numbering after syntax errors or untyped blocks", () => {
    const result = checkSchema(`<script type="application/ld+json">{broken}</script>${script({ name: "Untyped" })}${script(org)}`);
    expect(result.blocks.map(b => [b.index, b.valid])).toEqual([[1, false], [2, true], [3, true]]);
    expect(result.entities[0].source).toEqual({ block: 3, pointer: "" });
  });
  it("preserves extraction boundaries and locates FAQ declarations rather than inventing nested coverage", () => {
    const faq = { "@type": "FAQPage", mainEntity: [{ name: "Question?", acceptedAnswer: { text: "Answer" } }] };
    const result = checkSchema(script({ "@graph": [faq, { "@type": "Article", author: org }] }));
    expect(result.entities.map(e => [e.type, e.source?.pointer])).toEqual([["FAQPage", "/@graph/0"], ["Article", "/@graph/1"]]);
    expect(result.entities[0].missingRequired).toEqual([]);
    expect(result.entities[1].missingRequired).toEqual(["headline", "datePublished"]);
  });
  it("does not trust page-supplied source metadata", () => {
    expect(checkSchema(script({ ...org, source: { block: 99, pointer: "/fake" } })).entities[0].source).toEqual({ block: 1, pointer: "" });
  });
  it("bounds deep source pointers without dropping declarations or inventing shortened locations", () => {
    let value: unknown = org;
    for (let i = 0; i < 90; i++) value = { ...org, "@graph": [value] };
    const result = checkSchema(script(value));
    expect(result.entities).toHaveLength(91);
    expect(result.entities.every(e => e.source?.block === 1 && (e.source.pointer === undefined || e.source.pointer.length <= 512))).toBe(true);
    expect(result.entities.some(e => e.source?.pointer === undefined)).toBe(true);
    expect(result.entities.at(-1)?.source?.pointer).toBe("");
  });
  it("preserves derived locations through the real API response with mocked fetch and usage", async () => {
    const { fetchHtmlPage } = await import("@/lib/scrape");
    vi.mocked(fetchHtmlPage).mockResolvedValue({ html: script(org) + script({ "@graph": [org] }), finalUrl: "https://example.invalid/page" });
    const { POST } = await import("@/app/api/tools/schema-checker/route");
    const response = await POST(new Request("https://example.invalid/api/tools/schema-checker", { method: "POST", body: JSON.stringify({ url: "https://example.invalid/page" }) }));
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.entities.map((e: { source: unknown }) => e.source)).toEqual([{ block: 1, pointer: "" }, { block: 2, pointer: "/@graph/0" }]);
    const { commitUsage, releaseUsage } = await import("@/lib/usage-limits");
    expect(commitUsage).toHaveBeenCalledTimes(1);
    expect(releaseUsage).not.toHaveBeenCalled();
  });

  it("locates the first non-text FAQ answer within a fetched graph and clears it on retest", async () => {
    const { fetchHtmlPage } = await import("@/lib/scrape");
    const { POST } = await import("@/app/api/tools/schema-checker/route");
    for (const text of [false, "On Friday."]) {
      const faq = { "@type": "FAQPage", mainEntity: [
        { name: "Where?", acceptedAnswer: { text: "Here." } },
        { name: "When?", acceptedAnswer: { text } },
      ] };
      vi.mocked(fetchHtmlPage).mockResolvedValueOnce({ html: script(org) + script({ "@graph": [org, faq] }), finalUrl: "https://example.invalid/page" });
      const response = await POST(new Request("https://example.invalid/api/tools/schema-checker", {
        method: "POST", body: JSON.stringify({ url: "https://example.invalid/page" }),
      }));
      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.entities[2]).toMatchObject({
        source: { block: 2, pointer: "/@graph/1" },
        missingRequired: text === false ? ["1 question needs review. Question 2: check answer text."] : [],
      });
    }
  });
});

describe("single-node JSON-LD graphs", () => {
  const faq = (text: string) => ({
    "@type": "FAQPage",
    mainEntity: [{ "@type": "Question", name: "When?", acceptedAnswer: { "@type": "Answer", text } }],
  });

  it("keeps an FAQ visible while repairing its answer locally", async () => {
    const { checkPastedSchema } = await import("@/lib/schema-paste");
    for (const text of ["", "On Friday."]) {
      const input = { "@context": "https://schema.org", "@graph": faq(text) };
      const result = checkPastedSchema(JSON.stringify(input));
      expect(result).toEqual(checkSchema(script(input)));
      expect(result.entities).toMatchObject([{
        type: "FAQPage", source: { block: 1, pointer: "/@graph" },
        missingRequired: text ? [] : ["1 question needs review. Question 1: check answer text."],
      }]);
      expect(result.suggestions.join(" ")).not.toContain("add FAQPage");
    }
  });

  it("returns the original pointer without a synthetic zero in a fetched named graph", async () => {
    const { fetchHtmlPage } = await import("@/lib/scrape");
    const { POST } = await import("@/app/api/tools/schema-checker/route");
    vi.mocked(fetchHtmlPage).mockResolvedValueOnce({ html: script(org) + script([{ "@id": "https://example.com/faq", "@graph": faq("Today.") }]), finalUrl: "https://example.invalid/page" });
    const response = await POST(new Request("https://example.invalid/api/tools/schema-checker", {
      method: "POST", body: JSON.stringify({ url: "https://example.invalid/page" }),
    }));
    expect(response.status).toBe(200);
    expect((await response.json()).entities[1]).toMatchObject({
      type: "FAQPage", source: { block: 2, pointer: "/0/@graph" }, missingRequired: [],
    });
  });

  it("preserves order, array indices and unassessed neighbors across mixed graph forms", () => {
    const result = checkSchema(script({ "@graph": [{ "@graph": org }, { "@type": "Recipe" }] }));
    expect(result.entities.map(e => [e.type, e.source?.pointer, e.rulesChecked])).toEqual([
      ["Organization", "/@graph/0/@graph", true], ["Recipe", "/@graph/1", false],
    ]);
  });

  it("does not treat a typed literal, ordinary property or scalar as a graph node", () => {
    for (const graph of [null, 1, "FAQPage", { "@value": "Today", "@type": "https://example.org/date" }, { nested: faq("Today.") }]) {
      expect(checkSchema(script({ "@graph": graph })).entities).toEqual([]);
    }
  });
});

describe("HTML template fragments in fetched schema", () => {
  const faq = script({ "@type": "FAQPage", mainEntity: { name: "When?", acceptedAnswer: { text: "Today" } } });
  const broken = '<script type="application/ld+json">{broken}</script>';

  it("does not pass an unpublished FAQ or suggest duplicate markup", () => {
    const result = checkSchema(`<template>${faq}</template>`);
    expect(result).toMatchObject({ templateBlocks: 1, blocks: [], entities: [], types: [], suggestions: [] });
    expect(checkSchema(faq)).not.toHaveProperty("templateBlocks");
    expect(checkSchema(faq).entities[0].missingRequired).toEqual([]);
  });

  it("counts nested and sibling template scripts without parsing them", () => {
    const result = checkSchema(`<body>${script(org)}<template><div>${broken}${faq}</div><template>${faq}</template></template><template>${faq}</template>${faq}`);
    expect(result.templateBlocks).toBe(4);
    expect(result.blocks).toEqual(checkSchema(script(org) + faq).blocks);
    expect(result.entities.map(e => [e.type, e.source?.block])).toEqual([["Organization", 1], ["FAQPage", 2]]);
    expect(result.suggestions).toEqual([]);
  });

  it("preserves syntax repair for document scripts and ignores non-JSON templates", () => {
    const result = checkSchema(`<template>${faq}</template>${broken}`);
    expect(result.blocks).toHaveLength(1);
    expect(result.suggestions[0]).toContain("fail to parse");
    expect(checkSchema('<template><script type="application/json">{}</script></template>' + faq)).toEqual(checkSchema(faq));
  });

  it("returns only a count for excluded content through the URL route", async () => {
    const { fetchHtmlPage } = await import("@/lib/scrape");
    const { POST } = await import("@/app/api/tools/schema-checker/route");
    vi.mocked(fetchHtmlPage).mockResolvedValueOnce({ html: `<template>${script({ "@type": "TemplateMarker" })}</template>${faq}`, finalUrl: "https://example.invalid/page" });
    const response = await POST(new Request("https://example.invalid/api/tools/schema-checker", {
      method: "POST", body: JSON.stringify({ url: "https://example.invalid/page" }),
    }));
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.templateBlocks).toBe(1);
    expect(JSON.stringify(data)).not.toContain("TemplateMarker");
    expect(data.entities[0].source.block).toBe(1);
  });
});

it.each(["", "/login?private=marker", "?private=marker"])("reports only destination change for suffix %s", async suffix => {
  const { fetchHtmlPage } = await import("@/lib/scrape");
  const { POST } = await import("@/app/api/tools/schema-checker/route");
  const url = "https://example.invalid/page";
  const html = script({ ...org, destinationChanged: !suffix });
  vi.mocked(fetchHtmlPage).mockResolvedValueOnce({ html, finalUrl: url + suffix });
  const response = await POST(new Request("https://example.invalid/api/tools/schema-checker", {
    method: "POST", body: JSON.stringify({ url, destinationChanged: !suffix }),
  }));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ url, ...checkSchema(html), destinationChanged: Boolean(suffix) });
});
