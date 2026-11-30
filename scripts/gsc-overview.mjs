// Public Actions logs cannot be a private Search Console analytics delivery channel.
// Keep the legacy entrypoint as a read-only connectivity check; never print rows,
// totals, property identifiers, credentials or provider error bodies here.
import { getAccessToken } from "./lib/gsc-auth.mjs";
import { overviewRange } from "./lib/gsc-opportunities.mjs";

try {
  const site = process.env.GSC_SITE_URL;
  if (!site) throw new Error("Missing configuration");
  const range = overviewRange(process.env.DAYS || 28);
  const token = await getAccessToken({ readOnly: true });
  const response = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`,
    {
      method: "POST",
      signal: AbortSignal.timeout(30_000),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      // One bounded ungrouped request verifies authorized read access. Its data is discarded.
      body: JSON.stringify({ ...range, type: "web", dataState: "final", rowLimit: 1 }),
    },
  );
  if (!response.ok) {
    await response.body?.cancel().catch(() => undefined);
    throw new Error("Read unavailable");
  }
  const data = await response.json();
  if (!data || typeof data !== "object" || Array.isArray(data) || "error" in data ||
      (data.rows !== undefined && !Array.isArray(data.rows))) throw new Error("Invalid response");
  console.log("GSC read-only connectivity verified. Analytics are intentionally omitted from public logs.");
} catch {
  // Includes token-exchange/network/configuration failures: their messages can contain private data.
  console.error("GSC read-only connectivity check failed. Private error details are omitted.");
  process.exitCode = 1;
}
