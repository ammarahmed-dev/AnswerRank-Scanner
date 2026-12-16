import { getScoringComparison, type ScoringComparison } from "@/lib/scoring-comparison";
import type { CheckResult, PreviousScanSummary } from "@/types/index";

const RANK = { fail: 0, warn: 1, pass: 2 } as const;

export type ReportChange = { id: string; label: string; from: CheckResult["status"]; to: CheckResult["status"] };

export type ReportDiff = {
  comparison: ScoringComparison;
  scoreDelta: number | null;
  previousScore: number;
  previousScannedAt: string;
  improved: ReportChange[];
  regressed: ReportChange[];
  /** Checks that exist now but did not exist in the previous scan. */
  added: number;
  unchanged: number;
  missing: number;
  matched: ReportChange[];
  unverified: ReportChange[];
};

// Prefer structured resource evidence. Some older and reader-only checks
// carry the scanner's unavailable marker only in their detail text.
function unavailable(check: CheckResult) {
  const state = check.diagnostic?.state;
  if (state) return state !== "not_found" && state !== "available";
  if (check.status !== "warn") return false;
  const detail = check.detail ?? "";
  return detail.startsWith("Not verified -") ||
    detail.startsWith("PageSpeed lab data unavailable") ||
    detail === "Readability could not be calculated" ||
    detail.includes("could not be verified") ||
    detail.includes("AI bot access cannot be verified");
}

/** Interpret score/status changes only when both reports record the same scoring method. */
export function diffReports(score: number, checks: CheckResult[], previous: PreviousScanSummary, methodologyVersion?: string): ReportDiff {
  const comparison = getScoringComparison(methodologyVersion, previous.methodologyVersion);
  if (comparison !== "same_method") {
    return { comparison, scoreDelta: null, previousScore: previous.score, previousScannedAt: previous.scannedAt, improved: [], regressed: [], added: 0, unchanged: 0, missing: 0, matched: [], unverified: [] };
  }
  const before = new Map(previous.checks.map((c) => [c.id, c]));
  const improved: ReportChange[] = [];
  const regressed: ReportChange[] = [];
  const matched: ReportChange[] = [];
  const unverified: ReportChange[] = [];
  let unchanged = 0;
  let added = 0;

  for (const check of checks) {
    const old = before.get(check.id);
    if (!old) { added++; continue; }
    before.delete(check.id);
    const change = { id: check.id, label: check.label, from: old.status, to: check.status };
    // Some warnings are credit for unavailable evidence. Never present these as repairs.
    if (unavailable(check)) {
      unverified.push(change);
      continue;
    }
    matched.push(change);
    if (RANK[check.status] > RANK[old.status]) improved.push(change);
    else if (RANK[check.status] < RANK[old.status]) regressed.push(change);
    else unchanged++;
  }

  return { comparison, scoreDelta: score - previous.score, previousScore: previous.score, previousScannedAt: previous.scannedAt, improved, regressed, added, unchanged, missing: before.size, matched, unverified };
}

export const statusLabel = { fail: "Fail", warn: "Warning", pass: "Pass" };

export function retestGroups(diff: ReportDiff) {
  const groups = [
    { label: "Now passing", items: diff.matched.filter(c => c.from !== "pass" && c.to === "pass") },
    { label: "Still flagged", items: diff.matched.filter(c => c.from !== "pass" && c.to !== "pass") },
    { label: "Newly flagged", items: diff.matched.filter(c => c.from === "pass" && c.to !== "pass") },
  ] as const;
  const stillPassing = diff.matched.filter(c => c.from === "pass" && c.to === "pass").length;
  return { groups, stillPassing };
}
