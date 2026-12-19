import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const { packages } = JSON.parse(readFileSync("package-lock.json", "utf8"));
const fromNext = createRequire(require.resolve("next/package.json"));
const fromSharp = createRequire(fromNext.resolve("sharp"));
const semver: { satisfies(version: string, range: string): boolean } = fromSharp("semver");

describe("image dependency version checks", () => {
  it("keeps GHSA-rfgr-cjwv-66j6 affected 7.x releases out of the lockfile", () => {
    const affected = Object.keys(packages).filter(path =>
      path.endsWith("/node_modules/semver") || path === "node_modules/semver"
    ).filter(path => semver.satisfies(packages[path].version, ">=7.0.0 <7.8.6"));
    expect(affected).toEqual([]);
  });

  it("resolves a patched parser compatible with Sharp's declared range", () => {
    const { version } = fromSharp("semver/package.json");
    const { dependencies } = packages["node_modules/next/node_modules/sharp"] ?? packages["node_modules/sharp"];
    expect(semver.satisfies(version, dependencies.semver)).toBe(true);
    expect(semver.satisfies(version, ">=7.0.0 <7.8.6")).toBe(false);
  });
});
