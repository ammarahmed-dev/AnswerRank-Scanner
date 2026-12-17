import { expect, it } from "vitest";
import { review, type Review } from "@/lib/proposal-review";

const ready: Review = { received: true, authorized: true, scope: "fixes", findings: [2], checked: true };

it.each([{ received: false }, { authorized: false }, { checked: false }, { scope: "" as const },
  { findings: [] }, { findings: [99] }, { findings: [0, 1, 2, 3] },
  { scope: "ongoing" as const, findings: [0, 1, 2] }])("holds incomplete or over-limit work %j", change => {
  expect(review({ ...ready, ...change })).toEqual({ hold: expect.any(String) });
});

it.each([["fixes", "Fixes Sprint", 3], ["key-pages", "AEO/GEO Foundation", 3],
  ["ongoing", "Ongoing Optimization", 2]] as const)("respects %s without adding findings", (scope, label, count) => {
  const { draft } = review({ ...ready, scope, findings: [2, 0, 1].slice(0, count) });
  expect(draft).toContain(label);
  expect(draft).toContain("FAQ validator");
  expect(draft).not.toContain("Broken internal link");
  for (const step of ["Free repair", "Proposed work", "Verification"]) expect(draft?.split(step)).toHaveLength(count + 1);
  expect(draft).toContain("Owner review required");
});
