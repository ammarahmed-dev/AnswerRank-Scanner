import { describe, expect, it } from "vitest";
import { compareFaqChecks } from "@/lib/faq-retest";
import { checkJsonLdBlocks } from "@/lib/schema-check-core";

const good = JSON.stringify({ "@type": "FAQPage", mainEntity: [
  { "@type": "Question", name: "Where?", acceptedAnswer: { "@type": "Answer", text: "Here." } },
] });
const bad = JSON.stringify({ "@type": "FAQPage", mainEntity: [] });
const page = (...blocks: string[]) => ({ url: "https://example.invalid/", ...checkJsonLdBlocks(blocks) });

describe("FAQ URL retests", () => {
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
