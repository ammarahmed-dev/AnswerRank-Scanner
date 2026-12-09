// This entrypoint never emits rows, metrics, property IDs, tokens or provider error details.
import fs from "node:fs/promises";
import { getAccessToken } from "./lib/gsc-auth.mjs";
import { SITE, validateRequest, collectReport, sealReport } from "./lib/gsc-private-report.mjs";

try {
  const requestBytes = await fs.readFile(process.env.GSC_REQUEST_FILE);
  if (requestBytes.length > 8192) throw new Error();
  const request = JSON.parse(requestBytes.toString("utf8"));
  const publicKey = validateRequest(request, process.env.GITHUB_REF);
  if (!process.env.GSC_ENCRYPTED_FILE ||
      !/^[a-f0-9]{40}$/.test(process.env.GSC_COLLECTOR_SHA ?? "") || !/^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA ?? "")) throw new Error();
  const token = await getAccessToken({ readOnly: true });
  if (typeof token !== "string" || !token) throw new Error();
  async function readJson(url, options = {}) {
    const response = await fetch(url, {
      ...options, signal: AbortSignal.timeout(30_000),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    });
    if (!response.ok) { await response.body?.cancel().catch(() => undefined); throw new Error(); }
    const reader = response.body.getReader();
    const chunks = []; let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read(); if (done) break;
        size += value.byteLength;
        if (size > 4 * 1024 * 1024) { await reader.cancel(); throw new Error(); }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  }
  const sites = await readJson("https://www.googleapis.com/webmasters/v3/sites");
  const identity = Array.isArray(sites.siteEntry) && sites.siteEntry.find(entry => entry.siteUrl === SITE && ["siteOwner", "siteFullUser", "siteRestrictedUser"].includes(entry.permissionLevel));
  if (!identity) throw new Error();
  const query = body => readJson(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(identity.siteUrl)}/searchAnalytics/query`, { method: "POST", body: JSON.stringify(body) });
  const report = await collectReport(query);
  report.requestId = request.requestId;
  report.requestCommit = process.env.GITHUB_SHA;
  report.collectorCommit = process.env.GSC_COLLECTOR_SHA;
  const envelope = sealReport(report, publicKey, request.requestId);
  await fs.writeFile(process.env.GSC_ENCRYPTED_FILE, JSON.stringify(envelope), { mode: 0o600, flag: "wx" });
  console.log("Encrypted private GSC report ready. Plaintext analytics are omitted.");
} catch {
  console.error("Private GSC report unavailable. Private error details are omitted.");
  process.exitCode = 1;
}
