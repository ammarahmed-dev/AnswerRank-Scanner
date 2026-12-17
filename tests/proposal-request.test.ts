import { afterEach, expect, it, vi } from "vitest";
import { prepareRequest, proposalTopics, requestMessage, takeRequest } from "@/lib/proposal-request";
import { SERVICES_PATH } from "@/lib/service-enquiry";

const destination = SERVICES_PATH + "?source=report#enquiry";
afterEach(() => {
  takeRequest("");
  vi.useRealTimers();
});

it("limits suggestions to reviewed labels and combines overlapping checks", () => {
  expect(proposalTopics(["og_tags", "og_image", "__proto__", "unknown", "faq_schema"])).toEqual(["Social previews", "FAQ markup"]);
  expect(proposalTopics([])).toEqual([]);
  expect(requestMessage(["https://example.invalid", "constructor"])).toBe("");
});

it("transfers only the selected topics once", () => {
  prepareRequest(["FAQ markup", "Private detail", "FAQ markup"]);
  const message = takeRequest(destination);
  expect(message).toContain("confirm which changes are needed");
  expect(message.match(/FAQ markup/g)).toHaveLength(1);
  expect(message).not.toMatch(/Private detail|Meta description/);
  expect(takeRequest(destination)).toBe("");
});

it("discards interrupted, unrelated and cleared drafts", () => {
  vi.useFakeTimers();
  prepareRequest(["Page title"]);
  vi.advanceTimersByTime(15000);
  expect(takeRequest(destination)).toBe("");
  prepareRequest(["Page title"]);
  expect(takeRequest(SERVICES_PATH)).toBe("");
  expect(takeRequest(destination)).toBe("");
  prepareRequest(["Page title"]);
  prepareRequest([]);
  expect(takeRequest(destination)).toBe("");
});
