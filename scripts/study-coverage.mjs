// Offline only. Run from the repository with Node 22+ and compare stdout
// with public/research/search-rule-coverage-2026-10-04.csv.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const file = new URL("../data/ai-readiness-study.json", import.meta.url);
const { collectedAt, results } = JSON.parse(readFileSync(file, "utf8"));
assert.equal(collectedAt, "2026-10-04");
assert.equal(results.length, 85);
assert.equal(new Set(results.map(site => site.domain)).size, results.length);
const categories = ["SaaS", "Media", "Ecommerce", "AI companies"];
// Use the three tokens from the October collector, independent of today's scanner.
const agents = ["oai-searchbot", "claude-searchbot", "perplexitybot"];
const blocked = site => site.blocked.some(token => agents.includes(token));
for (const site of results) {
  assert.ok(categories.includes(site.category));
  assert.equal(typeof site.homeReachable, "boolean");
  assert.equal(typeof site.robotsReachable, "boolean");
  assert.equal(blocked(site), site.blocksSearchCrawler);
  if (!site.robotsReachable) assert.equal(site.blocked.length, 0);
}

console.log("collected_at,category,sites,both_readable,robots_only,home_only,neither,search_blocks_both_readable,search_blocks_robots_only");
for (const category of categories) {
  const sites = results.filter(site => site.category === category);
  const both = sites.filter(s => s.robotsReachable && s.homeReachable);
  const robotsOnly = sites.filter(s => s.robotsReachable && !s.homeReachable);
  const homeOnly = sites.filter(s => !s.robotsReachable && s.homeReachable);
  const neither = sites.filter(s => !s.robotsReachable && !s.homeReachable);
  console.log([collectedAt, category, sites.length, both.length, robotsOnly.length,
    homeOnly.length, neither.length, both.filter(blocked).length, robotsOnly.filter(blocked).length].join(","));
}
