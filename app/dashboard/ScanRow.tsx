import { ArrowUpRight } from "lucide-react";
import type { AccountReport } from "@/lib/account-reports";

type Props = {
  report: Pick<AccountReport, "id" | "url" | "score" | "created_at" | "unlocked" | "previousScore">;
  locked: boolean;
  isPro: boolean;
};

export default function ScanRow({ report, locked, isPro }: Props) {
  const when = new Date(report.created_at);
  const previous = report.previousScore;
  const delta = typeof previous === "number" ? report.score - previous : null;
  const direction = delta === null || delta === 0 ? "" : delta > 0 ? "dashboard-delta-up" : "dashboard-delta-down";

  return (
    <div className="dashboard-report-row">
      <a href={`/report?id=${encodeURIComponent(report.id)}`} className="dashboard-report-link">
        <div style={{ minWidth: 0 }}>
          <div className="dashboard-url-row">
            <strong>{report.url}</strong>
            {locked && <span className="onetime-full-badge">Full Report</span>}
          </div>
          <span>
            {Number.isNaN(when.getTime()) ? "Date unavailable" : (
              <time dateTime={when.toISOString()}>{when.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</time>
            )}
            {report.unlocked && !locked && " · Full Report"}
          </span>
          {delta !== null && (
            <span>
              Previous {previous} · <b className={direction}>{delta === 0 ? "Unchanged" : `${delta > 0 ? "+" : ""}${delta} ${Math.abs(delta) === 1 ? "point" : "points"}`}</b>
            </span>
          )}
          {isPro && <span style={{ color: "#00e5a0" }}>Open report to retest →</span>}
        </div>
        <em><span className="sr-only">Current score </span>{report.score}</em>
        <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
      </a>
    </div>
  );
}
