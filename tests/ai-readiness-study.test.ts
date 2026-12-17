import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { STUDY_DATE, STUDY_SITES, compareOpenAiRules, computeStats, pct } from "@/lib/ai-readiness-study";

describe("ai readiness study data", () => {
  it("matches the 85 sites named in the page title", () => {
    expect(STUDY_SITES).toHaveLength(85);
    expect(new Set(STUDY_SITES.map((s) => s.domain)).size).toBe(85);
  });

  it("keeps blocked-crawler fields consistent", () => {
    for (const s of STUDY_SITES) {
      expect(s.blocksAnyAi).toBe(s.blocked.length > 0);
      expect(s.blocksGptbot).toBe(s.blocked.includes("gptbot"));
      if (!s.robotsReachable) expect(s.blocked).toEqual([]);
    }
  });

  it("computes stats over readable robots files only", () => {
    const stats = computeStats(STUDY_SITES);
    expect(stats.robotsChecked).toBe(STUDY_SITES.filter((s) => s.robotsReachable).length);
    expect(stats.blocksGptbot).toBeLessThanOrEqual(stats.robotsChecked);
    expect(pct(1, 4)).toBe(25);
    expect(pct(1, 0)).toBe(0);
  });
});

describe("OpenAI search and training comparison", () => {
  it("counts search-only blocks separately and never infers an allow from missing data", () => {
    const row = STUDY_SITES[0];
    expect(compareOpenAiRules([
      { ...row, robotsReachable: true, blocked: ["oai-searchbot", "claudebot"] },
      { ...row, robotsReachable: true, blocked: ["perplexitybot"] },
      { ...row, robotsReachable: false, blocked: [] },
    ])).toEqual({ trainingOnly: 0, searchOnly: 1, both: 0, neither: 1, unreadable: 1 });
  });

  it("reproduces the dated CSV and keeps every site in exactly one group", () => {
    const csv = readFileSync("public/research/openai-root-rules-2026-10-04.csv", "utf8");
    expect(STUDY_DATE).toBe("2026-10-04");
    const lines = csv.trim().split(/\r?\n/).slice(1);
    const categories = [...new Set(STUDY_SITES.map(s => s.category))];
    expect(lines.map(line => line.split(",")[1]).sort()).toEqual(categories.sort());
    for (const line of lines) {
      const [date, category, ...counts] = line.split(",");
      expect(date).toBe(STUDY_DATE);
      const sites = STUDY_SITES.filter(s => s.category === category);
      const { unreadable, trainingOnly, searchOnly, both, neither } = compareOpenAiRules(sites);
      expect(counts.map(Number)).toEqual([sites.length, computeStats(sites).robotsChecked,
        unreadable, trainingOnly, searchOnly, both, neither]);
      expect(unreadable + trainingOnly + searchOnly + both + neither).toBe(sites.length);
    }
    expect(compareOpenAiRules(STUDY_SITES)).toEqual({
      trainingOnly: 10, searchOnly: 0, both: 3, neither: 59, unreadable: 13,
    });
  });
});
