import { describe, expect, it } from "vitest";
import { generateKeyPairSync, createPrivateKey } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync, readdirSync, statSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { validateRequest, reportWindows, collectReport, validateRows, sealReport, openReport, SITE } from "../scripts/lib/gsc-private-report.mjs";
type QueryBody = { dimensions: string[]; rowLimit: number; startRow: number; dimensionFilterGroups?: unknown; [key: string]: unknown };
const keys = generateKeyPairSync("rsa", { modulusLength: 3072, publicKeyEncoding: { type: "spki", format: "pem" }, privateKeyEncoding: { type: "pkcs8", format: "pem" } });
const now = new Date("2026-12-09T10:00:00Z");
const requestId = "123456abcdef123456abcdef";
const ref = `refs/heads/claude/gsc-private-${requestId}`;
const request = { version: 1, requestId, createdAt: now.toISOString(), publicKeyPem: keys.publicKey };
const row = (dimensions: string[], count = 5) => ({ keys: dimensions.map(d => d === "page" ? "https://www.aeocheck.co/tools/schema-checker" : `synthetic-${d}-canary`), clicks: 1, impressions: count, ctr: 1 / count, position: 13.5 });

describe("private GSC evidence and delivery", () => {
  it("uses consecutive 28-day Pacific windows with a three-day cutoff, including boundaries", () => {
    expect(reportWindows(now)).toEqual({ current: { startDate: "2026-11-09", endDate: "2026-12-06" }, previous: { startDate: "2026-10-12", endDate: "2026-11-08" } });
    expect(reportWindows(new Date("2026-12-09T01:00:00Z")).current.endDate).toBe("2026-12-05");
    expect(reportWindows(new Date("2024-03-03T12:00:00Z")).current.endDate).toBe("2024-02-29");
    expect(reportWindows(new Date("2026-11-03T12:00:00Z")).current.endDate).toBe("2026-10-31");
  });
  it("accepts only a fresh, branch-bound strong public recipient key", () => {
    expect(validateRequest(request, ref, now).asymmetricKeyType).toBe("rsa");
    for (const input of [null, { ...request, other: true }, { ...request, version: 2 }, { ...request, publicKeyPem: keys.privateKey }, { ...request, requestId: "bad" }, { ...request, createdAt: "2026-12-08T20:00:00Z" }, { ...request, createdAt: "2026-12-09T11:00:00Z" }]) expect(() => validateRequest(input, ref, now)).toThrow();
    expect(() => validateRequest(request, "refs/heads/main", now)).toThrow();
    const weak = generateKeyPairSync("rsa", { modulusLength: 2048, publicKeyEncoding: { type: "spki", format: "pem" }, privateKeyEncoding: { type: "pkcs8", format: "pem" } });
    expect(() => validateRequest({ ...request, publicKeyPem: weak.publicKey }, ref, now)).toThrow();
  });
  it("keeps property totals ungrouped and separate from query rows; uses filtered page breakdowns", async () => {
    const bodies: Record<string, unknown>[] = [];
    const report = await collectReport(async (body: QueryBody) => { bodies.push(body); return { rows: [row(body.dimensions)] }; }, now);
    expect(report.periods.current.totals.dimensions).toEqual([]);
    expect(report.periods.current.totals.capped).toBe(false);
    expect(report.periods.current.totals.rows).toEqual([row([])]);
    expect(report.periods.previous.totals.range).toEqual(report.windows.previous);
    expect(report.daily.range).toEqual({ startDate: "2026-10-12", endDate: "2026-12-06" });
    expect(report.pageBreakdowns).toHaveLength(1);
    expect(report.pageBreakdowns[0].current.queryDevice.dimensions).toEqual(["query", "device"]);
    expect(bodies.length).toBe(15);
    for (const body of bodies) {
      expect(body).toMatchObject({ type: "web", dataState: "final" });
      expect(body.dimensions).not.toEqual(["query", "page"]);
      if (body.dimensionFilterGroups) expect(body.aggregationType).toBe("auto");
    }
    expect(bodies.filter(b => (b.dimensions as string[]).length === 0)).toHaveLength(2);
    expect(report.limits.join(" ")).toContain("not prove zero");
  });
  it("bounds pagination and treats a full final page conservatively without claiming completeness", async () => {
    const offsets: number[] = [];
    const report = await collectReport(async (body: QueryBody) => {
      if (body.dimensions.join() === "query" && !body.dimensionFilterGroups) { offsets.push(body.startRow); return { rows: Array.from({ length: body.rowLimit }, () => row(["query"])) }; }
      return { rows: [] };
    }, now);
    expect(offsets).toEqual([0, 1000, 0, 1000]);
    expect(report.periods.current.queries.rows).toHaveLength(2000);
    expect(report.periods.current.queries.capped).toBe(true);
    expect(report.periods.current.totals.rows).toEqual([]);
    expect(report.pageBreakdowns).toEqual([]);
  });
  it("restricts breakdowns to four observed tool/blog pages and keeps request count bounded", async () => {
    const report = await collectReport(async (body: QueryBody) => ({ rows: body.dimensions.join() === "page" ? Array.from({ length: 8 }, (_, i) => ({ ...row(["page"], i + 1), keys: [`https://www.aeocheck.co/tools/fixture-${i}`] })) : [] }), now);
    expect(report.pageBreakdowns.map(p => p.page)).toEqual([7, 6, 5, 4].map(i => `https://www.aeocheck.co/tools/fixture-${i}`));
    expect(report.requests).toBe(27);
  });
  it("rejects malformed provider rows rather than inventing zero metrics", () => {
    for (const data of [null, [], { error: "synthetic" }, { rows: {} }, { rows: [{ ...row(["query"]), clicks: "1" }] }, { rows: [{ ...row(["query"]), ctr: 2 }] }, { rows: [row(["query", "page"])] }]) expect(() => validateRows(data, ["query"], 10)).toThrow();
    expect(validateRows({}, [], 1)).toEqual([]);
  });
  it("retains a low-impression click leader and fills only the other three slots by impressions", async () => {
    const pages = Array.from({ length: 5 }, (_, i) => ({ ...row(["page"], 100 - i), clicks: 0, ctr: 0, keys: [`https://www.aeocheck.co/tools/fixture-${i}`] }));
    pages.push({ ...row(["page"], 2), clicks: 2, ctr: 1, keys: ["https://www.aeocheck.co/tools/fixture-click-driver"] });
    const report = await collectReport(async (body: QueryBody) => ({ rows: body.dimensions.join() === "page" ? pages : [] }), now);
    expect(report.pageBreakdowns.map(p => p.page)).toEqual(["fixture-click-driver", "fixture-0", "fixture-1", "fixture-2"].map(p => `https://www.aeocheck.co/tools/${p}`));
    expect(report.pageBreakdownSelection).toMatchObject({ maxPages: 4, clickLeader: pages[5].keys[0] });
    expect(report.requests).toBe(27);
    for (const p of report.pageBreakdowns) expect(p.current.queryDevice.filters).toEqual([{ dimension: "page", operator: "equals", expression: p.page }]);
  });
  it("uses an impression fallback for no returned clicks, with deterministic ties and no duplicate slots", async () => {
    const pages = ["b", "a", "c", "d", "e"].map(name => ({ ...row(["page"], 10), clicks: 0, ctr: 0, keys: [`https://www.aeocheck.co/blog/fixture-${name}`] }));
    const report = await collectReport(async (body: QueryBody) => ({ rows: body.dimensions.join() === "page" ? pages : [] }), now);
    expect(report.pageBreakdowns.map(p => p.page)).toEqual(["a", "b", "c", "d"].map(p => `https://www.aeocheck.co/blog/fixture-${p}`));
    expect(report.pageBreakdownSelection.clickLeader).toBeNull();
    expect(new Set(report.pageBreakdowns.map(p => p.page)).size).toBe(4);
  });
  it("uses both periods for the click leader while excluding non-tool/blog destinations", async () => {
    const leader = "https://www.aeocheck.co/tools/fixture-prior-driver";
    const report = await collectReport(async (body: QueryBody) => ({ rows: body.dimensions.join() === "page" ? [
      { ...row(["page"], 200), clicks: 100, ctr: 0.5, keys: ["https://www.aeocheck.co/"] },
      { ...row(["page"], 5), clicks: body.startDate === "2026-10-12" ? 3 : 0, ctr: 0, keys: [leader] },
      ...Array.from({ length: 5 }, (_, i) => ({ ...row(["page"], 100 - i), clicks: 0, ctr: 0, keys: [`https://www.aeocheck.co/blog/fixture-${i}`] })),
    ] : [] }), now);
    expect(report.pageBreakdownSelection.clickLeader).toBe(leader);
    expect(report.pageBreakdowns[0].page).toBe(leader);
    expect(report.pageBreakdowns).toHaveLength(4);
    expect(report.pageBreakdowns.some(p => p.page === "https://www.aeocheck.co/")).toBe(false);
  });
  it("encrypts exact synthetic data without plaintext leakage and rejects tampering/wrong recipient", () => {
    const report = { site: SITE, queries: ["private-query-canary", "سکیما مثال", "例子 💡"], clicks: 777, token: "synthetic-token-canary" };
    const envelope = sealReport(report, keys.publicKey, requestId);
    const wire = JSON.stringify(envelope);
    expect(wire).not.toMatch(/private-query-canary|synthetic-token-canary|aeocheck\.co|"clicks"|-----BEGIN/);
    expect(openReport(envelope, keys.privateKey, requestId)).toEqual(report);
    expect(sealReport(report, keys.publicKey, requestId).ciphertext).not.toBe(envelope.ciphertext);
    for (const field of ["tag", "ciphertext", "encryptedKey"] as const) {
      const bytes = Buffer.from(envelope[field], "base64"); bytes[0] ^= 1;
      expect(() => openReport({ ...envelope, [field]: bytes.toString("base64") }, keys.privateKey, requestId)).toThrow();
    }
    expect(() => openReport(envelope, keys.privateKey, "abcdef123456abcdef123456")).toThrow();
    expect(() => openReport({ ...envelope, iv: "%%%" }, keys.privateKey, requestId)).toThrow();
    const other = generateKeyPairSync("rsa", { modulusLength: 3072 });
    expect(() => openReport(envelope, other.privateKey, requestId)).toThrow();
  });
  it("the real collector entrypoint emits fixed logs and writes ciphertext only for success", () => {
    const dir = mkdtempSync(join(tmpdir(), "gsc-private-entry-"));
    try {
      const currentRequest = { ...request, createdAt: new Date().toISOString() };
      writeFileSync(join(dir, "request.json"), JSON.stringify(currentRequest));
      const mock = `globalThis.fetch = async (url, options) => {
        const mode=process.env.SYNTHETIC_MODE;
        if(String(url).includes('oauth2.googleapis.com')) {
          const jwt=new URLSearchParams(options.body).get('assertion'); const claims=JSON.parse(Buffer.from(jwt.split('.')[1],'base64url').toString());
          if(claims.scope!=='https://www.googleapis.com/auth/webmasters.readonly') throw Error('synthetic-private-scope-canary');
          if(mode==='token')return new Response('synthetic-private-provider-canary',{status:401});
          return Response.json({access_token:'synthetic-private-token-canary'});
        }
        if(String(url).endsWith('/sites'))return Response.json({siteEntry: mode==='permission'?[]:[{siteUrl:'sc-domain:aeocheck.co',permissionLevel:'siteFullUser'}]});
        if(!String(url).includes(encodeURIComponent('sc-domain:aeocheck.co')))throw Error('synthetic-site-canary');
        if(mode==='network')throw Error('synthetic-private-network-canary');
        if(mode==='http')return new Response('synthetic-private-provider-canary',{status:403});
        if(mode==='parse')return new Response('synthetic-private-parse-canary');
        if(mode==='shape')return Response.json({rows:[{keys:['synthetic-private-query-canary']}]});
        if(mode==='oversize')return new Response('X'.repeat(4*1024*1024+1));
        const body=JSON.parse(options.body);
        return Response.json({rows:[{keys:body.dimensions.map(d=>d==='page'?'https://www.aeocheck.co/tools/private-fixture':('synthetic-private-'+d+'-canary')),clicks:7,impressions:777,ctr:7/777,position:12.5}]});
      };`;
      writeFileSync(join(dir, "mock.mjs"), mock);
      for (const mode of ["success", "token", "network", "http", "parse", "shape", "oversize", "permission", "config"]) {
        const file = join(dir, `${mode}.json`);
        const run = spawnSync(process.execPath, ["--import", join(dir, "mock.mjs"), resolve("scripts/gsc-private-report.mjs")], { encoding: "utf8", timeout: 10000,
          env: { PATH: process.env.PATH, NODE_ENV: "test", GSC_REQUEST_FILE: join(dir, "request.json"), GSC_ENCRYPTED_FILE: file, GSC_CLIENT_EMAIL: mode === "config" ? "" : "synthetic@example.invalid", GSC_PRIVATE_KEY: keys.privateKey, GITHUB_REF: ref, GITHUB_SHA: "a".repeat(40), GSC_COLLECTOR_SHA: "b".repeat(40), SYNTHETIC_MODE: mode } });
        expect(run.status, mode).toBe(mode === "success" ? 0 : 1);
        expect(run.stdout + run.stderr).not.toMatch(/synthetic-private-|synthetic-site-|BEGIN|aeocheck\.co|Error:|stack|401|403/);
        expect(existsSync(file)).toBe(mode === "success");
        if (mode === "success") {
          const decrypted = openReport(JSON.parse(readFileSync(file, "utf8")), keys.privateKey, requestId);
          expect(decrypted.site).toBe(SITE);
          expect(decrypted.requestCommit).toBe("a".repeat(40));
          expect(decrypted.collectorCommit).toBe("b".repeat(40));
          expect(decrypted.periods.current.totals.rows[0].impressions).toBe(777);
          expect(decrypted.periods.current.queries.rows[0].keys[0]).toBe("synthetic-private-query-canary");
          expect(readFileSync(file, "utf8")).not.toContain("synthetic-private-query-canary");
          expect(statSync(file).mode & 0o777).toBe(0o600);
        }
      }
      expect(readdirSync(dir)).not.toContain("private-report.json");
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
  it("keeps local keys/plaintext outside Git and verifies provenance before writing", () => {
    const prepared = spawnSync(process.execPath, [resolve("scripts/gsc-private-local.mjs"), "prepare"], { encoding: "utf8", timeout: 10000 });
    expect(prepared.status).toBe(0);
    const p = JSON.parse(prepared.stdout);
    try {
      expect(p.directory.startsWith(resolve(".") + "/")).toBe(false);
      expect(statSync(p.directory).mode & 0o777).toBe(0o700);
      const publicRequest = JSON.parse(readFileSync(join(p.directory, "request.json"), "utf8"));
      expect(publicRequest.publicKeyPem).toContain("BEGIN PUBLIC KEY");
      expect(JSON.stringify(publicRequest)).not.toContain("PRIVATE KEY");
      const privateKey = readFileSync(join(p.directory, "recipient-private.pem"));
      expect(createPrivateKey(privateKey).asymmetricKeyType).toBe("rsa");
      const envelope = sealReport({ site: SITE, requestId: p.requestId, requestCommit: "a".repeat(40), collectorCommit: "b".repeat(40), data: "synthetic-private-query-canary" }, publicRequest.publicKeyPem, p.requestId);
      const artifact = join(p.directory, "cipher.json"); writeFileSync(artifact, JSON.stringify(envelope));
      const run = (sha: string) => spawnSync(process.execPath, [resolve("scripts/gsc-private-local.mjs"), "decrypt", p.directory, artifact, sha, "b".repeat(40)], { encoding: "utf8", timeout: 5000 });
      expect(run("c".repeat(40)).status).toBe(1);
      expect(existsSync(join(p.directory, "private-report.json"))).toBe(false);
      const done = run("a".repeat(40)); expect(done.status).toBe(0);
      expect(done.stdout + done.stderr).not.toContain("synthetic-private");
      expect(JSON.parse(readFileSync(join(p.directory, "private-report.json"), "utf8")).data).toBe("synthetic-private-query-canary");
    } finally { rmSync(p.directory, { recursive: true, force: true }); }
  });
  it("workflow runs trusted main code for explicit request branches with read permissions and ciphertext-only upload", () => {
    const flow = readFileSync(".github/workflows/gsc-private-report.yml", "utf8");
    expect(flow).toContain('branches: ["claude/gsc-private-*"]');
    expect(flow).toContain('paths: [".github/gsc-private-request.json"]');
    expect(flow).toContain("ref: main");
    expect(flow).toContain("node collector/scripts/gsc-private-report.mjs");
    expect(flow).toContain("contents: read");
    expect(flow).toContain("retention-days: 1");
    expect(flow).not.toMatch(/pull_request|workflow_dispatch|schedule:|: write|npm (ci|install)|upload.*private-report\.json\*/);
    expect(flow).toContain("path: ${{ runner.temp }}/gsc-private-report.json");
    expect(flow.match(/persist-credentials: false/g)).toHaveLength(2);
  });
});
