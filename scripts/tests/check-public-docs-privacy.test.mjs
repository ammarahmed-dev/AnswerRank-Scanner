import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { metricLineNumbers, inspectPublicDocs } from "../check-public-docs-privacy.mjs";

const script = resolve("scripts/check-public-docs-privacy.mjs");
function withRoot(fn) {
  const root = mkdtempSync(join(tmpdir(), "aeocheck-doc-privacy-"));
  try { mkdirSync(join(root, "docs")); return fn(root); }
  finally { rmSync(root, { recursive: true, force: true }); }
}

test("detects synthetic prose and serialized metric rows without returning their contents", () => {
  for (const value of ["777 impressions", "12 clicks", "3.4K impressions", "1,234 impr", '"impressions": 777', '"clicks": 12', "CTR: 0.4%", "pos 12.3", "position=12.3"]) {
    assert.deepEqual(metricLineNumbers("Synthetic private-query-canary: " + value), [1]);
  }
  assert.deepEqual(metricLineNumbers("A decision\r\nSynthetic private-query-canary: 777 impressions"), [2]);
});

test("preserves dates, engineering counts, public study data and qualitative measurement plans", () => {
  assert.deepEqual(metricLineNumbers("2026-12-06: 1,253 tests in 114 files; 25 checks; study of 85 public sites.\nCompare query/page clicks, impressions and CTR privately.\nStrategy: queries at position 4-20 are a candidate, not a measured rank."), []);
});

test("CLI fails on nested Markdown canary without echoing it, then passes after safe replacement", () => withRoot(root => {
  mkdirSync(join(root, "docs", "nested"));
  const file = join(root, "docs", "nested", "notes.MD");
  writeFileSync(file, "private-query-canary 777 impressions; private-page-canary");
  const bad = spawnSync(process.execPath, [script], { cwd: root, encoding: "utf8" });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /matched content is omitted/);
  assert.doesNotMatch(bad.stdout + bad.stderr, /private-query-canary|private-page-canary|777/);
  writeFileSync(file, "Keep query and page evidence private; review the existing tool.");
  writeFileSync(join(root, "docs", "ignored.json"), '{"impressions":777}');
  const good = spawnSync(process.execPath, [script], { cwd: root, encoding: "utf8" });
  assert.equal(good.status, 0);
  assert.match(good.stdout, /check passed/);
}));

test("CLI sanitizes inspection errors instead of printing filesystem details", () => withRoot(root => {
  rmSync(join(root, "docs"), { recursive: true });
  const result = spawnSync(process.execPath, [script], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /could not inspect documentation/);
  assert.doesNotMatch(result.stderr, /ENOENT|aeocheck-doc-privacy-|Error:/);
}));

test("the actual current public documentation passes the bounded guard", async () => {
  assert.deepEqual(await inspectPublicDocs(resolve("docs")), []);
});
