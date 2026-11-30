import { afterEach, describe, expect, it, vi } from "vitest";
import { generateKeyPairSync } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { overviewRange, opportunityQueries, collectEvidence, evidenceLine,
  LONG_QUERY_PATTERN, PRIORITY_PAGE_PATTERN, BRAND_PATTERN } from "../scripts/lib/gsc-opportunities.mjs";
import { getAccessToken } from "../scripts/lib/gsc-auth.mjs";

const range = { startDate: "2026-09-26", endDate: "2026-10-23" };
const row = (query = "how to measure saas visibility", impressions = 10) => ({
  keys: [query, "https://www.aeocheck.co/blog/aeo-for-saas"],
  clicks: 0, impressions, ctr: 0, position: 17.98765,
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("GSC opportunity evidence", () => {
  it("uses Pacific calendar dates at a UTC date boundary", () => {
    expect(overviewRange(28, new Date("2026-10-25T01:00:00Z"))).toEqual({
      startDate: "2026-09-25", endDate: "2026-10-22",
    });
    expect(overviewRange(28, new Date("2026-10-25T12:00:00Z"))).toEqual(range);
  });
  it("handles leap days and DST using calendar days", () => {
    expect(overviewRange(2, new Date("2024-03-02T16:00:00Z"))).toEqual({
      startDate: "2024-02-28", endDate: "2024-02-29",
    });
    expect(overviewRange(1, new Date("2026-11-02T16:00:00Z"))).toEqual({
      startDate: "2026-10-31", endDate: "2026-10-31",
    });
  });
  it.each([0, -1, 366, 1.5, "oops", Infinity])("rejects invalid window %s", (days) => {
    expect(() => overviewRange(days)).toThrow("DAYS");
  });
  it("requests actual pairs under one fixed finalized Web window", () => {
    const specs = opportunityQueries(range);
    expect(specs).toHaveLength(3);
    for (const spec of specs) expect(spec.body).toMatchObject({
      ...range, dimensions: ["query", "page"], type: "web", dataState: "final",
      aggregationType: "auto", dimensionFilterGroups: [{ groupType: "and" }],
    });
    const filters = specs[2].body.dimensionFilterGroups[0].filters;
    expect(filters).toContainEqual({ dimension: "query", operator: "excludingRegex", expression: BRAND_PATTERN });
    expect(specs[0].body.dimensionFilterGroups[0].filters[0].dimension).toBe("query");
  });
  it("matches long queries across whitespace without requiring ASCII words", () => {
    const pattern = new RegExp(LONG_QUERY_PATTERN);
    expect(pattern.test(" how to\nmeasure saas visibility ")).toBe(true);
    expect(pattern.test("best aeo checker")).toBe(false);
    expect(pattern.test("cómo medir visibilidad de marca")).toBe(true);
  });
  it("restricts priority paths to the intended property and exact pages", () => {
    const pattern = new RegExp(PRIORITY_PAGE_PATTERN);
    expect(pattern.test(row().keys[1])).toBe(true);
    expect(pattern.test("https://aeocheck.co/blog/aeo-for-saas/")).toBe(true);
    expect(pattern.test("https://evil.example/blog/aeo-for-saas")).toBe(false);
    expect(pattern.test(row().keys[1] + "-copy")).toBe(false);
    expect(pattern.test(row().keys[1] + "?draft=1")).toBe(false);
  });
  it("paginates the same filters and reports a bounded full-page cap", async () => {
    const query = vi.fn().mockResolvedValueOnce([row("b", 1), row("a", 30)])
      .mockResolvedValueOnce([row("c", 20), row("d", 2)]);
    const body = opportunityQueries(range)[0].body;
    const result = await collectEvidence(query, body, { pageSize: 2, maxPages: 2 });
    expect(result.capped).toBe(true);
    expect(result.rows.map((r: ReturnType<typeof row>) => r.keys[0])).toEqual(["a", "c", "d", "b"]);
    expect(query.mock.calls.map(([b]) => b.startRow)).toEqual([0, 2]);
    expect(query.mock.calls[1][0]).toMatchObject({ ...body, rowLimit: 2 });
  });
  it("stops at a short or empty page and does not interpret no rows as completeness", async () => {
    const query = vi.fn().mockResolvedValue([]);
    expect(await collectEvidence(query, {})).toEqual({ rows: [], capped: false });
    expect(query).toHaveBeenCalledTimes(1);
  });
  it("propagates API failures instead of returning partial successful evidence", async () => {
    const query = vi.fn().mockResolvedValueOnce([row()]).mockRejectedValueOnce(new Error("HTTP 403"));
    await expect(collectEvidence(query, {}, { pageSize: 1 })).rejects.toThrow("HTTP 403");
    await expect(collectEvidence(async () => null, {})).rejects.toThrow("Invalid evidence response");
    await expect(collectEvidence(query, {}, { maxPages: 0 })).rejects.toThrow("bounds");
  });
  it("preserves full query/page labels and precision on one escaped JSON line", () => {
    const item = row("how to " + "measure ".repeat(30) + "\n::warning::hello");
    const line = evidenceLine(item);
    expect(line.split("\n")).toHaveLength(1);
    expect(JSON.parse(line)).toMatchObject({ query: item.keys[0], page: item.keys[1], position: 17.98765 });
    expect(() => evidenceLine({ ...item, position: NaN })).toThrow("Invalid");
  });
});

describe("GSC overview integration", () => {
  const privateKey = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey
    .export({ type: "pkcs8", format: "pem" }).toString();
  it("uses readonly scope only for the overview, preserving sitemap write scope by default", async () => {
    vi.stubEnv("GSC_CLIENT_EMAIL", "fixture@example.invalid");
    vi.stubEnv("GSC_PRIVATE_KEY", privateKey.replace(/\n/g, "\\n"));
    const scopes: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (_url, init) => {
      const jwt = new URLSearchParams(init.body).get("assertion")!;
      scopes.push(JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString()).scope);
      return Response.json({ access_token: "fixture-token" });
    }));
    await getAccessToken({ readOnly: true });
    await getAccessToken();
    expect(scopes).toEqual(["https://www.googleapis.com/auth/webmasters.readonly",
      "https://www.googleapis.com/auth/webmasters"]);
  });
  const canary = 'PRIVATE-GSC-CANARY';
  const harness = (mode: string, strict = false) => `
    import assert from 'node:assert/strict';
    let reads = 0;
    globalThis.fetch = async (url, init) => {
      if (String(url).includes('oauth2.googleapis.com')) {
        const jwt = new URLSearchParams(init.body).get('assertion');
        assert.equal(JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url')).scope, 'https://www.googleapis.com/auth/webmasters.readonly');
        if (${JSON.stringify(mode)} === 'auth') return new Response('${canary} token error fixture@example.invalid', { status: 401 });
        return Response.json({ access_token: '${canary}-token' });
      }
      reads++;
      if (${strict}) {
        assert(String(url).endsWith('/searchAnalytics/query'));
        const body = JSON.parse(init.body);
        assert.equal(body.type, 'web'); assert.equal(body.dataState, 'final');
        assert.equal(body.rowLimit, 1); assert.equal(body.dimensions, undefined);
        assert.equal(init.headers.Authorization, 'Bearer ${canary}-token');
        assert(init.signal instanceof AbortSignal);
      }
      if (${JSON.stringify(mode)} === 'error') return new Response('${canary} private response', { status: 403 });
      if (${JSON.stringify(mode)} === 'network') throw new Error('${canary} private network details');
      if (${JSON.stringify(mode)} === 'parse') return new Response('${canary} invalid JSON');
      if (${JSON.stringify(mode)} === 'shape') return Response.json({ error: '${canary}' });
      if (${JSON.stringify(mode)} === 'empty') return Response.json({});
      return Response.json({ rows: [${JSON.stringify(row(canary, 938475))}] });
    };
    await import('./scripts/gsc-overview.mjs');
    if (${strict}) assert.equal(reads, 1);`;
  const env = () => ({ ...process.env, GSC_CLIENT_EMAIL: "fixture@example.invalid",
    GSC_PRIVATE_KEY: privateKey, GSC_SITE_URL: "sc-domain:example.invalid", DAYS: "28" });
  it("never publishes returned private rows or metrics through the real entrypoint", () => {
    const output = execFileSync(process.execPath, ["--input-type=module", "-e", harness('success')], { env: env() }).toString();
    expect(output).toBe('GSC read-only connectivity verified. Analytics are intentionally omitted from public logs.\n');
    for (const privateValue of [canary, '938475', 'example.invalid', privateKey]) expect(output).not.toContain(privateValue);
  });
  it("makes one bounded ungrouped finalized-Web read with the existing readonly scope", () => {
    const result = spawnSync(process.execPath, ["--input-type=module", "-e", harness('success', true)], { env: env(), encoding: "utf8" });
    expect(result.status).toBe(0); expect(result.stderr).toBe('');
  });
  it("accepts an authorized empty response without inventing metrics", () => {
    const result = spawnSync(process.execPath, ["--input-type=module", "-e", harness('empty')], { env: env(), encoding: "utf8" });
    expect(result.status).toBe(0); expect(result.stdout).toContain('connectivity verified');
    expect(result.stdout).not.toMatch(/zero|0 clicks|no traffic/);
  });
  it.each(['auth', 'error', 'network', 'parse', 'shape'])("fails closed and redacts %s error details from both output streams", (mode) => {
    const result = spawnSync(process.execPath, ["--input-type=module", "-e", harness(mode)], { env: env(), encoding: "utf8" });
    expect(result.status).toBe(1); expect(result.stdout).toBe('');
    expect(result.stderr).toBe('GSC read-only connectivity check failed. Private error details are omitted.\n');
    for (const privateValue of [canary, 'fixture@example.invalid', privateKey]) expect(result.stdout + result.stderr).not.toContain(privateValue);
  });
  it("rejects missing configuration and invalid windows before any external request", () => {
    for (const overrides of [{ GSC_SITE_URL: '' }, { DAYS: 'private-invalid-window' }]) {
      const result = spawnSync(process.execPath, ["--input-type=module", "-e", "globalThis.fetch = () => { throw new Error('FETCH_MUST_NOT_RUN'); }; await import('./scripts/gsc-overview.mjs');"], { env: { ...env(), ...overrides }, encoding: 'utf8' });
      expect(result.status).toBe(1); expect(result.stdout).toBe('');
      expect(result.stderr).toBe('GSC read-only connectivity check failed. Private error details are omitted.\n');
    }
  });
});
