import type { SchemaCheckResult } from "./schema-check-core";

export type UrlCheck = SchemaCheckResult & { url: string; destinationChanged?: boolean };

function counts(result: UrlCheck) {
  const faq = result.entities.filter(entity => entity.type === "FAQPage");
  return {
    found: faq.length,
    entries: faq.reduce<number | null>((total, { faqEntryCount }) =>
      total === null || faqEntryCount === undefined ? null : total + faqEntryCount, 0),
    flagged: faq.filter(entity => entity.missingRequired.length > 0).length,
    invalid: result.blocks.filter(block => !block.valid).length,
    unknown: faq.some(entity => entity.rulesChecked !== true),
  };
}

// Never retain the input or infer that two declarations are the same entity.
export function compareFaqChecks(previous: UrlCheck | null, current: UrlCheck) {
  if (!previous?.url || previous.url !== current.url) return null;
  if (previous.destinationChanged !== false || current.destinationChanged !== false) return null;
  const before = counts(previous);
  const after = counts(current);
  if (before.unknown || after.unknown) return null;

  let note = "Matching counts can hide changes. Compare the answers with the visible FAQ.";
  if (before.invalid || after.invalid) {
    note = "Invalid JSON can hide declarations. The two checks may cover different content.";
  } else if (!after.found) {
    note = "No FAQPage was found this time. Missing markup cannot confirm a repair.";
  } else if (before.found !== after.found) {
    note = "The number of declarations changed. Verify which questions are still included.";
  } else if (before.entries !== null && after.entries !== null && after.entries < before.entries) {
    note = "Fewer entries can hide an unresolved issue. Check which questions still appear on the page, restore any missing markup for those questions and retest.";
  } else if (after.flagged !== before.flagged && after.entries !== before.entries) {
    note = "Field issues are counted by declaration. Check individual questions against the visible FAQ.";
  }
  return { before, after, note };
}
