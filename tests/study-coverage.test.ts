import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { describe, expect, it, vi } from "vitest";
import { STUDY_SITES } from "@/lib/ai-readiness-study";
import Study from "@/app/research/ai-readiness-study/page";

vi.mock("@/app/components/SiteHeader", () => ({ default: () => null }));
vi.mock("@/app/components/SiteFooter", () => ({ default: () => null }));

const csv = "/research/search-rule-coverage-2026-10-04.csv";

describe("October snapshot coverage", () => {
  it("matches the fixed hand-selected domain list without executing the collector", () => {
    const source = readFileSync("scripts/ai-readiness-study.mjs", "utf8");
    const selected = [...source.matchAll(/^  "?([\w ]+)"?: "([^"]+)"\.split\(" "\)/gm)]
      .flatMap(([, category, names]) => names.split(" ").map(domain => ({ category, domain })));
    expect(selected).toEqual(STUDY_SITES.map(({ category, domain }) => ({ category, domain })));
  });

  it("regenerates the exact category CSV offline and partitions all observations", () => {
    const output = execFileSync(process.execPath, ["scripts/study-coverage.mjs"], { encoding: "utf8" });
    expect(output).toEqual(readFileSync("public" + csv, "utf8"));
    const counts = output.trim().split("\n").slice(1).map(line => line.split(",").slice(2).map(Number));
    expect(counts).toEqual([[49,43,2,1,3,0,0], [21,8,4,0,9,2,3], [10,7,3,0,0,1,1], [5,3,2,0,0,0,0]]);
    for (const [n, both, robots, home, neither, kept, dropped] of counts) {
      expect(both + robots + home + neither).toBe(n);
      expect(kept).toBeLessThanOrEqual(both);
      expect(dropped).toBeLessThanOrEqual(robots);
    }
  });

  it("shows both denominators with an accessible citation and a dated download", () => {
    const $ = load(renderToStaticMarkup(createElement(Study)));
    const section = $('section[aria-labelledby="homepage-coverage"]');
    expect(section.find("#homepage-coverage")).toHaveLength(1);
    expect(section.find('a[href="#homepage-coverage"]')).toHaveLength(1);
    expect(section.find("a[download]").attr("href")).toBe(csv);
    expect(section.find("tbody tr").toArray().map(row => $(row).find("td").text())).toEqual(["3 of 61", "4 of 11", "7 of 72"]);
    const text = section.text().replace(/\s+/g, " ");
    for (const phrase of ["2026-10-04", "2026-12-22", "4 of 7", "13 sites", "12 failed both", "study-coverage.mjs"]) expect(text).toContain(phrase);
  });
});
