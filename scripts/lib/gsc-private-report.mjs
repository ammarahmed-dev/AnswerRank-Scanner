// Private analytics stay in memory until encrypted. No Google credentials belong in this module.
import { createPublicKey, publicEncrypt, privateDecrypt, randomBytes, createCipheriv, createDecipheriv, constants } from "node:crypto";
export const SITE = "sc-domain:aeocheck.co";
export const MAX_REPORT_BYTES = 16 * 1024 * 1024;
const ALGORITHM = "RSA-OAEP-SHA256+A256GCM";
const fail = () => { throw new Error("Private report unavailable"); };

export function validateRequest(request, ref, now = new Date()) {
  if (!request || Object.keys(request).sort().join(",") !== "createdAt,publicKeyPem,requestId,version" || request.version !== 1 ||
      typeof request.requestId !== "string" || !/^[a-f0-9]{24}$/.test(request.requestId) || ref !== `refs/heads/claude/gsc-private-${request.requestId}` ||
      typeof request.publicKeyPem !== "string" || request.publicKeyPem.length > 4096 ||
      !/^-----BEGIN PUBLIC KEY-----\n[A-Za-z0-9+/=\r\n]+\n-----END PUBLIC KEY-----\s*$/.test(request.publicKeyPem)) fail();
  if (typeof request.createdAt !== "string") fail();
  const age = now.getTime() - Date.parse(request.createdAt);
  if (!Number.isFinite(age) || age < -600_000 || age > 12 * 3600_000) fail();
  const key = createPublicKey(request.publicKeyPem);
  if (key.asymmetricKeyType !== "rsa" || key.asymmetricKeyDetails.modulusLength < 3072 || key.asymmetricKeyDetails.modulusLength > 4096) fail();
  return key;
}

export function reportWindows(now = new Date()) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = name => day.find(p => p.type === name).value;
  const end = new Date(`${part("year")}-${part("month")}-${part("day")}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() - 3);
  const shift = (date, days) => { const d = new Date(date); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
  const current = { startDate: shift(end, -27), endDate: shift(end, 0) };
  return { current, previous: { startDate: shift(end, -55), endDate: shift(end, -28) } };
}

export function validateRows(data, dimensions, limit) {
  if (!data || typeof data !== "object" || Array.isArray(data) || "error" in data || (data.rows !== undefined && !Array.isArray(data.rows))) fail();
  const rows = data.rows ?? [];
  if (rows.length > limit) fail();
  for (const row of rows) {
    const keys = row.keys ?? [];
    if (!Array.isArray(keys) || keys.length !== dimensions.length || keys.some(k => typeof k !== "string" || k.length > 8192) ||
        [row.clicks, row.impressions, row.ctr, row.position].some(n => !Number.isFinite(n) || n < 0) || row.ctr > 1) fail();
  }
  return rows;
}

export async function collectReport(query, now = new Date()) {
  const windows = reportWindows(now);
  let requests = 0;
  async function table(range, dimensions, filters = [], { pageSize = 1000, maxPages = 2 } = {}) {
    const rows = [];
    let capped = false;
    for (let page = 0; page < maxPages; page++) {
      if (++requests > 40) fail();
      const body = { ...range, type: "web", dataState: "final", dimensions, aggregationType: dimensions.includes("page") || filters.length ? "auto" : "byProperty", rowLimit: pageSize, startRow: page * pageSize,
        ...(filters.length ? { dimensionFilterGroups: [{ groupType: "and", filters }] } : {}) };
      const batch = validateRows(await query(body), dimensions, pageSize);
      rows.push(...batch);
      if (!dimensions.length || batch.length < pageSize) break;
      capped = page === maxPages - 1;
    }
    return { range, dimensions, filters, rows, capped, rowLimit: pageSize, maxPages };
  }
  async function period(range) {
    return {
      // A single ungrouped row is the property total, never a sum of anonymized query rows.
      totals: await table(range, [], [], { pageSize: 1, maxPages: 1 }),
      queries: await table(range, ["query"]),
      pages: await table(range, ["page"]),
      devices: await table(range, ["device"]),
      countryDevice: await table(range, ["country", "device"]),
    };
  }
  const periods = { current: await period(windows.current), previous: await period(windows.previous) };
  const daily = await table({ startDate: windows.previous.startDate, endDate: windows.current.endDate }, ["date"], [], { pageSize: 60, maxPages: 1 });
  // Keep the returned click driver even when impression-only ranking would omit it.
  // Four slots and the existing request budget stay unchanged; missing rows are not zero traffic.
  const pages = new Map();
  for (const period of [periods.current, periods.previous]) {
    for (const row of period.pages.rows) {
      const page = row.keys[0];
      if (/^https:\/\/(?:www\.)?aeocheck\.co\/(?:tools|blog)\//.test(page)) {
        const prior = pages.get(page) ?? { page, clicks: 0, impressions: 0 };
        pages.set(page, { page, clicks: prior.clicks + row.clicks, impressions: prior.impressions + row.impressions });
      }
    }
  }
  const byImpressions = (a, b) => b.impressions - a.impressions || a.page.localeCompare(b.page);
  const ranked = [...pages.values()].sort(byImpressions);
  const clickLeader = [...ranked].filter(row => row.clicks > 0).sort((a, b) => b.clicks - a.clicks || byImpressions(a, b))[0]?.page ?? null;
  const selected = [...(clickLeader ? [clickLeader] : []), ...ranked.filter(row => row.page !== clickLeader).map(row => row.page)].slice(0, 4);
  const pageBreakdowns = [];
  for (const page of selected) {
    const filters = [{ dimension: "page", operator: "equals", expression: page }];
    const breakdown = async range => ({
      queries: await table(range, ["query"], filters, { pageSize: 1000, maxPages: 1 }),
      queryDevice: await table(range, ["query", "device"], filters, { pageSize: 1000, maxPages: 1 }),
    });
    pageBreakdowns.push({ page, current: await breakdown(windows.current), previous: await breakdown(windows.previous) });
  }
  const report = { version: 1, site: SITE, collectedAt: now.toISOString(), searchType: "web", dataState: "final", windows, periods, daily, pageBreakdowns, requests,
    pageBreakdownSelection: { strategy: "combined-period click leader, then impression leaders", maxPages: 4, clickLeader },
    limits: ["Three-day lag is a conservative request cutoff, not a completeness guarantee.", "Query anonymization and API top-row limits apply even when capped is false.", "A full bounded page is conservatively capped; property totals are not query sums.", "Missing date/query/page rows do not prove zero traffic.", "Average positions mix queries/devices/countries; seven-day movement is alert-only.", "Four page breakdowns use returned tool/blog rows only: one positive-click leader across both periods, then impression leaders; not all URLs or conversions."] };
  if (Buffer.byteLength(JSON.stringify(report)) > MAX_REPORT_BYTES) fail();
  return report;
}

const aad = requestId => Buffer.from(`aeocheck-private-gsc:v1:${requestId}`);
export function sealReport(report, publicKey, requestId) {
  if (!/^[a-f0-9]{24}$/.test(requestId)) fail();
  const plain = Buffer.from(JSON.stringify(report));
  if (plain.length > MAX_REPORT_BYTES) fail();
  const key = randomBytes(32);
  try {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(aad(requestId));
    const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()]);
    return { version: 1, algorithm: ALGORITHM, requestId, encryptedKey: publicEncrypt({ key: publicKey, oaepHash: "sha256", padding: constants.RSA_PKCS1_OAEP_PADDING }, key).toString("base64"), iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), ciphertext: ciphertext.toString("base64") };
  } finally { key.fill(0); plain.fill(0); }
}
export function openReport(envelope, privateKey, expectedId) {
  if (!/^[a-f0-9]{24}$/.test(expectedId) || envelope.version !== 1 || envelope.algorithm !== ALGORITHM || envelope.requestId !== expectedId) fail();
  const decode = name => {
    const value = envelope[name];
    if (typeof value !== "string" || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) fail();
    const bytes = Buffer.from(value, "base64");
    if (bytes.toString("base64") !== value) fail();
    return bytes;
  };
  const iv = decode("iv"), tag = decode("tag"), ciphertext = decode("ciphertext"), wrapped = decode("encryptedKey");
  if (iv.length !== 12 || tag.length !== 16 || ciphertext.length > MAX_REPORT_BYTES || wrapped.length > 512) fail();
  const key = privateDecrypt({ key: privateKey, oaepHash: "sha256", padding: constants.RSA_PKCS1_OAEP_PADDING }, wrapped);
  try {
    if (key.length !== 32) fail();
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAAD(aad(expectedId)); decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    try { return JSON.parse(plain.toString("utf8")); } finally { plain.fill(0); }
  } finally { key.fill(0); }
}
