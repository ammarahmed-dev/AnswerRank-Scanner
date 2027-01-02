import { readBoundedText } from "@/lib/bounded-body";
import { requestBillingJson } from "@/lib/billing-storage";
import { getSupabaseServerUrl, getSupabaseServiceHeaders } from "@/lib/supabase-config";
import { isUuid } from "@/lib/uuid";

type ReportRow = { user_id: string | null; url: string; result: Record<string, unknown> | null };

/** Reports carry the whole scan, so they need a larger read bound than billing rows. */
async function reportRequest(query: string, init: RequestInit = {}): Promise<unknown> {
  const signal = AbortSignal.timeout(10_000);
  const response = await fetch(`${getSupabaseServerUrl()}/rest/v1/reports?${query}`, {
    ...init,
    headers: { ...getSupabaseServiceHeaders(), ...(init.method === "PATCH" ? { Prefer: "return=representation" } : {}) },
    cache: "no-store",
    redirect: "error",
    signal,
  });
  if (!response.ok) {
    await response.body?.cancel().catch(() => undefined);
    throw new Error("Report storage is unavailable.");
  }
  return JSON.parse(await readBoundedText(response, 2_000_000, signal)) as unknown;
}

/** Unlocks the buyer's report and returns its URL, or null when there is no report they may unlock. */
async function unlockReport(reportId: string, userId: string): Promise<string | null> {
  const id = `id=eq.${reportId}`;
  const rows = await reportRequest(`${id}&select=user_id,url,result&limit=1`);
  if (!Array.isArray(rows)) throw new Error("Report storage returned an invalid response.");
  const report = rows[0] as ReportRow | undefined;
  // Guest scans have no owner yet; the buyer claims theirs.
  if (!report?.result || (report.user_id && report.user_id !== userId)) return null;

  const result = { ...report.result, unlocked: true, unlockedAt: new Date().toISOString(), isFullReport: true };
  delete (result as Record<string, unknown>).onetimeLockMessage;
  const updated = await reportRequest(`${id}&select=id`, { method: "PATCH", body: JSON.stringify({ user_id: userId, result }) });
  if (!Array.isArray(updated) || updated.length !== 1) throw new Error("Report unlock affected no row.");
  return report.url;
}

/**
 * Sets up what a one-time order buys: the report it was bought from (if any) and a fresh set of
 * scans. Runs before the order is recorded, so a failure is retried; a recorded order is skipped,
 * so redelivery cannot refill used scans.
 */
export async function grantOnetimeScans(input: { eventId: string; userId: string; reportId: string | null }): Promise<void> {
  const seen = await requestBillingJson(`/rest/v1/webhook_events?event_id=eq.${input.eventId}&select=event_id`);
  if (!Array.isArray(seen)) throw new Error("Billing ledger is unavailable.");
  if (seen.length) return;

  const url = input.reportId && isUuid(input.reportId) ? await unlockReport(input.reportId, input.userId) : null;
  const updated = await requestBillingJson(`/rest/v1/profiles?id=eq.${encodeURIComponent(input.userId)}&select=id`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    // The purchased report already used the first of the four scans.
    body: JSON.stringify({ onetime_url: url, onetime_scan_count: url ? 1 : 0 }),
  });
  if (!Array.isArray(updated) || updated.length !== 1) throw new Error("One-time scans were not granted.");
}
