import { describe, expect, it } from "vitest";
import { compareFaqChecks } from "@/lib/faq-retest";
import { checkJsonLdBlocks } from "@/lib/schema-check-core";

const good = JSON.stringify({ "@type": "FAQPage", mainEntity: [
  { "@type": "Question", name: "Where?", acceptedAnswer: { "@type": "Answer", text: "Here." } },
] });
const bad = JSON.stringify({ "@type": "FAQPage", mainEntity: [] });
const page = (...blocks: string[]) => ({ destinationChanged: false, url: "https://example.invalid/", ...checkJsonLdBlocks(blocks) });

describe("FAQ URL retests", () => {
  it("requires a confirmed matching destination on both attempts", () => {
    const first = page(bad);
    const second = page(good);
    for (const destinationChanged of [true, undefined]) {
      expect(compareFaqChecks({ ...first, destinationChanged }, second)).toBeNull();
      expect(compareFaqChecks(first, { ...second, destinationChanged })).toBeNull();
      expect(compareFaqChecks({ ...first, destinationChanged }, { ...second, destinationChanged })).toBeNull();
    }
  });

  it("compares checked FAQ declarations only, without retaining page data", () => {
    const result = compareFaqChecks(page(bad, good, '{"@type":"Organization"}'), page(good, good));
    expect(result?.before).toMatchObject({ found: 2, flagged: 1 });
    expect(result?.after).toMatchObject({ found: 2, flagged: 0 });
    expect(JSON.stringify(result)).not.toMatch(/example.invalid|Where|mainEntity/);
  });

  it("does not treat disappearance or a syntax error as proof of repair", () => {
    expect(compareFaqChecks(page(bad), page())?.note).toContain("cannot confirm");
    expect(compareFaqChecks(page(bad, good), page(good))?.note).toContain("number of declarations changed");
    for (const [a, b] of [[page("{"), page(good)], [page(bad), page("{")]]) {
      expect(compareFaqChecks(a, b)?.note).toContain("Invalid JSON");
    }
    expect(compareFaqChecks(page(bad), page(bad))?.note).toContain("Matching counts");
  });

  it("flags lost entries even when a declaration stops reporting issues", () => {
    const mixed = JSON.parse(good);
    mixed.mainEntity.push({ name: "Private marker", acceptedAnswer: { text: "" } });
    const prior = page(JSON.stringify(mixed));
    const comparison = compareFaqChecks(prior, page(good));
    expect(comparison?.before).toMatchObject({ found: 1, flagged: 1, entries: 2 });
    expect(comparison?.after).toMatchObject({ found: 1, flagged: 0, entries: 1 });
    expect(comparison?.note).toContain("Fewer entries");
    expect(JSON.stringify(comparison)).not.toContain("Private marker");
    expect(compareFaqChecks(prior, page(good, "{"))?.note).toContain("Invalid JSON");
    mixed.mainEntity[1].acceptedAnswer.text = "Repaired";
    expect(compareFaqChecks(prior, page(JSON.stringify(mixed)))?.note).toContain("Matching counts");
  });

  it("counts raw slots across declarations without trusting input counts or resolving links", () => {
    const graph = JSON.stringify({ "@graph": [undefined, null, [], { "@id": "#q" }, [null, {}, {}]]
      .map(mainEntity => ({ "@type": "FAQPage", mainEntity, faqEntryCount: 99 })) });
    expect(compareFaqChecks(page(graph), page(bad))?.before.entries).toBe(4);
    expect(compareFaqChecks(page(graph), page(bad))?.after.entries).toBe(0);
  });

  it("keeps legacy declaration comparisons without inventing an entry total", () => {
    const legacy = page(good, good);
    delete legacy.entities[0].faqEntryCount;
    expect(compareFaqChecks(legacy, page(good))?.before.entries).toBeNull();
    expect(compareFaqChecks(page(good), legacy)?.after.entries).toBeNull();
  });

  it("requires consecutive same-URL results with known field coverage", () => {
    const result = page(good);
    expect(compareFaqChecks(null, result)).toBeNull();
    expect(compareFaqChecks(result, { ...result, url: result.url + "other" })).toBeNull();
    const paste = { ...result, url: "" };
    expect(compareFaqChecks(paste, paste)).toBeNull();
    const legacy = page(good);
    delete legacy.entities[0].rulesChecked;
    expect(compareFaqChecks(legacy, result)).toBeNull();
    expect(compareFaqChecks(result, legacy)).toBeNull();
  });
});
