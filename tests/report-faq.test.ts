import { describe, expect, it } from "vitest";
import { SAMPLE_REPORT } from "@/lib/sample-report";
import { getSchemaRecommendation, reportSchemaPlan } from "@/lib/report-view-model";
import { toolsForCheck } from "@/lib/tool-links";
import type { CheckResult, ScanResult } from "@/types/index";

function plan(status?: CheckResult["status"], saved = false, detected: string[] = []) {
  const report: ScanResult = {
    ...SAMPLE_REPORT,
    checks: status ? [{ id: "faq_schema", label: "FAQ Schema", status, weight: 10, detail: "" }] : [],
    schemaTypes: detected,
    aiInsights: saved ? {
      ...SAMPLE_REPORT.aiInsights!,
      schemaRecommendations: {
        detected, missing: ["FAQPage", "Article"], priority: "FAQPage", reasoning: "Old advice",
      },
    } : null,
  };
  return reportSchemaPlan(report, getSchemaRecommendation(report, [], "example.invalid"));
}

describe("FAQ report recommendations", () => {
  it("does not invent an FAQ requirement on a pass or absent check", () => {
    for (const result of [plan("pass"), plan(), plan("pass", true), plan(undefined, true)]) {
      expect(result.considerFaq).toBe(false);
      expect(result.missing).not.toContain("FAQPage");
      expect(result.reasoning).not.toMatch(/FAQ|Old advice/);
    }
    expect(plan("pass", true).priority).toBe("Article");
  });

  it("keeps detected markup out of missing types even for conflicting saved advice", () => {
    const result = plan("warn", true, ["faqpage"]);
    expect(result.detected).toEqual(["faqpage"]);
    expect(result.missing).toEqual(["Article"]);
    expect(result.considerFaq).toBe(false);
  });

  it("offers conditional review on a warning or legacy failure", () => {
    expect(plan("warn").missing.filter(t => t === "FAQPage")).toHaveLength(1);
    expect(plan("fail", true)).toMatchObject({
      priority: "FAQPage", considerFaq: true, reasoning: expect.stringContaining("only for real questions"),
    });
    expect(toolsForCheck("faq_schema").map(t => t.href)).toEqual([
      "/tools/faq-schema-generator", "/tools/faq-schema-validator",
    ]);
  });
});
