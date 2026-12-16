import { afterEach, expect, it, vi } from "vitest";
import { canOfferScannerDraft, prepareScannerDraft, takeScannerDraft } from "@/lib/scanner-handoff";

const page = "https://example.invalid/faq";
afterEach(() => {
  takeScannerDraft("/");
  vi.useRealTimers();
});

it("offers the checked page once, only to the scanner", () => {
  prepareScannerDraft(page);
  expect(takeScannerDraft("/#scanner")).toBe(page);
  expect(takeScannerDraft("/#scanner")).toBeUndefined();
  prepareScannerDraft(page);
  expect(takeScannerDraft("/?tab=compare#scanner")).toBeUndefined();
  expect(takeScannerDraft("/#scanner")).toBeUndefined();
});

it("discards interrupted handoffs", () => {
  vi.useFakeTimers();
  prepareScannerDraft(page);
  vi.advanceTimersByTime(15000);
  expect(takeScannerDraft("/#scanner")).toBeUndefined();
});

it.each(["", "not a URL", "file:///example", page + "?filter=x", page + "#about", "https://user@example.invalid/"])(
  "leaves the scanner blank for unsupported or sensitive address forms (%#)", address => {
    expect(canOfferScannerDraft(address)).toBe(false);
    prepareScannerDraft(page);
    prepareScannerDraft(address);
    expect(takeScannerDraft("/#scanner")).toBeUndefined();
  },
);
