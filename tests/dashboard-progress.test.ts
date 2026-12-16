import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import ScanRow from "@/app/dashboard/ScanRow";

const report = { id: "example", url: "https://example.invalid/guide", created_at: "2026-12-16T09:05:00Z", score: 72, previousScore: 72, unlocked: false };
const row = (changes = {}, locked = false, isPro = false) =>
  renderToStaticMarkup(createElement(ScanRow, { report: { ...report, ...changes }, locked, isPro }));

it("distinguishes an unchanged retest from a scan without a comparison", () => {
  const first = row({ previousScore: null });
  const repeat = row({ id: "repeat", created_at: "2026-12-16T09:25:00Z" });
  mkdirSync("test-results/services", { recursive: true });
  writeFileSync("test-results/services/dashboard-rows.html", first + repeat +
    row({ id: "gain", previousScore: 0, url: "https://example.invalid/" + "a".repeat(70) }, false, true));
  expect(repeat).toContain("Unchanged");
  expect(first).not.toContain("Unchanged");
});

it("shows the earlier score including zero and signed point changes", () => {
  expect(row({ previousScore: 0 })).toContain("Previous 0");
  expect(row({ previousScore: 0 })).toContain("+72 points");
  expect(row({ previousScore: 73 })).toContain("-1 point");
  expect(row({ previousScore: null })).not.toContain("Previous");
});

it("keeps the report destination and distinguishes same-day timestamps", () => {
  expect(row({ id: "a&b" })).toContain('/report?id=a%26b');
  expect(row()).toContain("2026-12-16T09:05:00.000Z");
  expect(row({ created_at: "invalid" })).toContain("Date unavailable");
  expect(row()).not.toContain("Open report to retest");
  expect(row({}, false, true)).toContain("Open report to retest");
  expect(row({ unlocked: true }, true).match(/Full Report/g)).toHaveLength(1);
  expect(row({ unlocked: true })).toContain("Full Report");
});
