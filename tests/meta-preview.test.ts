import { describe, expect, it } from "vitest";
import { resolveMetaPreviewImage } from "@/lib/meta-preview";

const fetched = "https://destination.example/articles/page?from=redirect";
describe("illustrative metadata image references", () => {
  it.each([
    ["cover.png", undefined, "https://destination.example/articles/cover.png"],
    ["/cover.png", undefined, "https://destination.example/cover.png"],
    ["//cdn.example/cover.png", undefined, "https://cdn.example/cover.png"],
    ["../cover.png?x=1&y=2", undefined, "https://destination.example/cover.png?x=1&y=2"],
    ["cover.png", "../media/", "https://destination.example/media/cover.png"],
    ["cover.png", "https://cdn.example/assets/", "https://cdn.example/assets/cover.png"],
    ["cover.png", "", "https://destination.example/articles/cover.png"],
    ["cover.png", "http://[", "https://destination.example/articles/cover.png"],
    ["cover.png", "javascript:alert(1)", "https://destination.example/articles/cover.png"],
    ["cover.png", "data:text/html,example", "https://destination.example/articles/cover.png"],
    ["https://images.example/cover.png", "mailto:author@example.test", "https://images.example/cover.png"],
    ["cover.png", "mailto:author@example.test", null],
    ["cover.png", "ftp://files.example/images/", null],
    ["https://images.example/cover.png", undefined, "https://images.example/cover.png"],
    ["data:image/png;base64,example", undefined, null],
    ["javascript:alert(1)", undefined, null],
    ["https://user:pass@images.example/cover.png", undefined, null],
    ["cover.png", "https://user:pass@images.example/assets/", null],
    ["", undefined, null],
  ])("resolves %s with base %s to %s", (raw, baseHref, expected) => {
    expect(resolveMetaPreviewImage(raw!, fetched, baseHref ?? undefined)).toBe(expected);
  });
  it("does not guess the fetched source for legacy responses", () => {
    expect(resolveMetaPreviewImage("/cover.png")).toBeNull();
    expect(resolveMetaPreviewImage("cover.png", undefined, "https://cdn.example/")).toBeNull();
    expect(resolveMetaPreviewImage("//cdn.example/cover.png")).toBeNull();
    expect(resolveMetaPreviewImage("https://cdn.example/cover.png")).toBe("https://cdn.example/cover.png");
    expect(resolveMetaPreviewImage("cover.png", "invalid")).toBeNull();
  });
});
