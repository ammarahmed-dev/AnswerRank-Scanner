import type { PreviousScanSummary, ScanResult } from "@/types/index";
import { diffReports } from "@/lib/report-diff";

export default function ReportChanges({ report, previous }: { report: ScanResult; previous: PreviousScanSummary }) {
  const diff = diffReports(report.score, report.checks, previous, report.methodology?.version);
  const when = new Date(diff.previousScannedAt);
  const dateLabel = Number.isNaN(when.getTime()) ? "" : ` on ${when.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
  if (diff.scoreDelta === null) {
    return (
      <section className="surface report-card print-section" aria-label="Changes since your last scan">
        <h3 className="section-heading">Since Your Last Scan</h3>
        <p className="section-kicker mt-1">Your earlier scan of this URL{dateLabel} scored {diff.previousScore} out of 100.</p>
        <p>{diff.comparison === "method_changed"
          ? "These scans used different scoring methods. Score and check changes cannot be interpreted as improvements or regressions."
          : "A scoring method was not recorded for one or both scans. Score and check changes cannot be compared reliably."}</p>
        <p>Use this scan as your new baseline, then retest with the same scoring method to compare changes.</p>
      </section>
    );
  }
  const groups = [
    { label: "Now passing", color: "#00e5a0", items: diff.matched.filter(c => c.from !== "pass" && c.to === "pass") },
    { label: "Still flagged", color: "#ffca74", items: diff.matched.filter(c => c.from !== "pass" && c.to !== "pass") },
    { label: "Newly flagged", color: "#ff8fa3", items: diff.matched.filter(c => c.from === "pass" && c.to !== "pass") },
  ];
  const status = { fail: "Fail", warn: "Warning", pass: "Pass" };
  const stillPassing = diff.matched.filter(c => c.from === "pass" && c.to === "pass").length;
  const rows = (items: typeof diff.matched, color: string) => (
    <ul className="space-y-2 text-sm [overflow-wrap:anywhere]">
      {items.map(item => (
        <li key={item.id}>
          {item.label}
          <span className="block text-xs" style={{ color }}>
            {status[item.from]} &rarr; {status[item.to]}
          </span>
        </li>
      ))}
    </ul>
  );
  const coverageChanged = diff.added + diff.missing + diff.unverified.length > 0;
  return (
    <section className="surface report-card print-section" aria-label="Changes since your last scan">
      <h3 className="section-heading">Since Your Last Scan</h3>
      <p className="section-kicker mt-1">Compared with your scan of this URL{dateLabel}. A warning still needs review.</p>
      <div className="score-breakdown-grid mt-4">
        <div className="score-breakdown-card">
          <div className="score-breakdown-head">
            <span>Score Change</span>
            <strong>{diff.scoreDelta > 0 ? "+" : ""}{diff.scoreDelta}</strong>
          </div>
          <p>{diff.previousScore} &rarr; {report.score} out of 100</p>
          <small>{diff.matched.length} compared<br />{stillPassing} kept passing</small>
        </div>
        {groups.map(({ label, color, items }) => (
          <div key={label} className="score-breakdown-card !justify-start gap-3">
            <div className="score-breakdown-head">
              <span>{label}</span>
              <strong style={{ color }}>{items.length}</strong>
            </div>
            {rows(items.slice(0, 3), color)}
            {items.length > 3 && (
              <details>
                <summary className="cursor-pointer text-sm underline focus-visible:outline-2" style={{ outlineColor: "#00e5a0", outlineOffset: 3 }}>
                  {items.length - 3} more<span className="sr-only"> {label.toLowerCase()}</span>
                </summary>
                {rows(items.slice(3), color)}
              </details>
            )}
          </div>
        ))}
      </div>
      {coverageChanged && (
        <div className="grid gap-1 text-sm [overflow-wrap:anywhere]" style={{ marginTop: 16 }}>
          <p><strong>Outside the comparison</strong> · Differences in coverage can affect scores.</p>
          {diff.unverified.length > 0 && <p>Could not verify &middot; {diff.unverified.map(c => c.label).join(", ")}. Retry to verify.</p>}
          {diff.missing > 0 && <p>Absent from this scan &middot; {diff.missing}. No retest result available.</p>}
          {diff.added > 0 && <p>Only in this scan &middot; {diff.added}. No earlier result available.</p>}
        </div>
      )}
    </section>
  );
}
