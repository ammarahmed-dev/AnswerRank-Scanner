"use client";

import MonitorScoreHistory from "./MonitorScoreHistory";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Globe,
  Loader2,
  Trash2,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  ChevronDown,
  ChevronUp,
  Plus,
  Activity,
  X,
} from "lucide-react";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import UpgradeButton from "../components/UpgradeButton";
import { getSafeSupabaseSession, getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { isMasterAdmin } from "@/lib/access";
import { useAuth } from "@/app/context/AuthContext";

// ── Types ─────────────────────────────────────────────────────────────────────

type MonitorItem = {
  id: string;
  url: string;
  label: string | null;
  frequency: "weekly" | "monthly";
  last_scanned_at: string | null;
  created_at: string;
  latest_score: number | null;
  latest_category_scores: Record<string, number> | null;
  previous_score: number | null;
  score_delta: number | null;
};

type Snapshot = {
  id: string;
  score: number;
  category_scores: Record<string, number> | null;
  scanned_at: string;
  methodology_version?: string | null;
};

type HistoryState =
  | { status: "loading" | "error" }
  | { status: "ready"; snapshots: Snapshot[] };

// ── Constants ─────────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  metadata: "Metadata",
  headings: "Headings",
  schema: "Schema",
  contentClarity: "Content Clarity",
  aiReadiness: "AI Readiness",
  performance: "Performance",
  trustSignals: "Trust Signals",
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function stripUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, "");
}

function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return trimmed;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  return `https://${trimmed}`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function scoreGrade(score: number) {
  if (score >= 80) return { grade: "A", cls: "monitor-grade-a" };
  if (score >= 65) return { grade: "B", cls: "monitor-grade-b" };
  if (score >= 50) return { grade: "C", cls: "monitor-grade-c" };
  return { grade: "D", cls: "monitor-grade-d" };
}

// ── SVG Sparkline ─────────────────────────────────────────────────────────────

// ── Main Component ─────────────────────────────────────────────────────────────

export default function MonitorClient() {
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();
  const { user, plan, isAdmin, loading: authLoading } = useAuth();
  const tokenRef = useRef<string>("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState<MonitorItem[]>([]);
  const [addUrl, setAddUrl] = useState("");
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState("");
  const [scanningId, setScanningId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [historyMap, setHistoryMap] = useState<Record<string, HistoryState>>({});
  const [dismissed, setDismissed] = useState(false);
  const [showUpgradeGate, setShowUpgradeGate] = useState(false);

  async function getToken() {
    if (!supabase) return null;
    const session = await getSafeSupabaseSession(supabase);
    return session?.access_token ?? null;
  }

  const authFetch = useCallback((path: string, init?: RequestInit) => {
    const token = tokenRef.current;
    return fetch(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(init?.headers ?? {}),
      },
    });
  }, []);

  async function loadItems(token: string) {
    const res = await fetch("/api/monitor", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) {
      setError("Could not load monitored URLs.");
      return;
    }
    const data = (await res.json()) as { items: MonitorItem[] };
    setItems(data.items);
  }

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace("/login?next=/monitor");
      return;
    }

    let cancelled = false;

    async function init() {
      const token = await getToken();
      if (cancelled) return;
      if (!token) {
        setLoading(false);
        return;
      }
      tokenRef.current = token;

      await loadItems(token);

      if (!cancelled) setLoading(false);
    }

    init();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user, plan, isAdmin]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAddError("");
    if (hasReachedLimit) {
      if (plan === "free") {
        setShowUpgradeGate(true);
        setDismissed(false);
      } else {
        setAddError("You have reached your monitor URL limit for this plan.");
      }
      return;
    }
    const normalizedUrl = normalizeUrl(addUrl);
    if (!normalizedUrl) return;
    if (normalizedUrl !== addUrl) setAddUrl(normalizedUrl);
    setAddLoading(true);

    const res = await authFetch("/api/monitor", {
      method: "POST",
      body: JSON.stringify({ url: normalizedUrl }),
    });

    setAddLoading(false);

    if (!res.ok) {
      const data = (await res.json().catch(() => ({ error: "Failed." }))) as { error?: string };
      setAddError(data.error ?? "Failed to add URL.");
      return;
    }

    setAddUrl("");
    await loadItems(tokenRef.current);
  }

  async function handleScan(id: string) {
    setScanningId(id);
    const res = await authFetch(`/api/monitor/${id}/scan`, { method: "POST" });
    setScanningId(null);

    if (!res.ok) {
      const data = (await res.json().catch(() => ({ error: "Scan failed." }))) as { error?: string };
      alert(data.error ?? "Scan failed.");
      return;
    }

    refreshHistory(id);
    await loadItems(tokenRef.current);
  }

  async function handleDelete(id: string) {
    if (!confirm("Remove this URL from monitoring? Its score history will be deleted.")) return;
    setDeletingId(id);
    const res = await authFetch(`/api/monitor/${id}`, { method: "DELETE" });
    setDeletingId(null);

    if (!res.ok) {
      alert("Delete failed. Please try again.");
      return;
    }

    if (expandedId === id) setExpandedId(null);
    setItems((prev) => prev.filter((item) => item.id !== id));
    setHistoryMap((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  async function handleFreqChange(id: string, frequency: "weekly" | "monthly") {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, frequency } : item))
    );
    await authFetch(`/api/monitor/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ frequency }),
    });
  }

  // A fresh loading object invalidates even an in-flight read. Closed rows
  // defer loading until opened, and ready rows reuse their cached results.
  function refreshHistory(id: string) {
    setHistoryMap(prev => ({ ...prev, [id]: { status: "loading" } }));
  }

  const activeHistory = expandedId ? historyMap[expandedId] : undefined;
  useEffect(() => {
    if (!expandedId || activeHistory?.status !== "loading") return;
    const id = expandedId;
    const controller = new AbortController();
    function finish(result: HistoryState) {
      if (controller.signal.aborted) return;
      setHistoryMap(prev => prev[id] === activeHistory ? { ...prev, [id]: result } : prev);
    }
    async function readHistory() {
      try {
        const res = await authFetch(`/api/monitor/${id}/history`, { signal: controller.signal, cache: "no-store" });
        if (!res.ok) return finish({ status: "error" });
        const data = await res.json();
        if (!Array.isArray(data?.snapshots)) return finish({ status: "error" });
        finish({ status: "ready", snapshots: data.snapshots });
      } catch {
        finish({ status: "error" });
      }
    }
    void readHistory();
    return () => controller.abort();
  }, [expandedId, activeHistory, authFetch]);

  function handleToggleExpand(id: string) {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);
    if (historyMap[id]?.status !== "ready") refreshHistory(id);
  }

  // ── Derived state ────────────────────────────────────────────────────────────

  const currentPlanLimit = isMasterAdmin({ plan, isAdmin })
    ? null
    : plan === "agency"
      ? null
      : plan === "pro"
        ? 10
        : 1; // matches /api/monitor and PLAN_LIMITS (onetime and free: 1)
  const hasReachedLimit = currentPlanLimit !== null && items.length >= currentPlanLimit;

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <main className="min-h-screen">
      <SiteHeader />

      <section className="app-container monitor-page">
        {loading && (
          <div className="page-loading">
            <div className="page-loading-spinner" />
            <span>Loading Monitor</span>
          </div>
        )}

        {!loading && error && (
          <div className="monitor-error surface card-pad">
            <strong>Could not load Monitor</strong>
            <p>{error}</p>
            <a href="/login?next=/monitor" className="btn btn-secondary">Log in again</a>
          </div>
        )}

        {!loading && !error && plan === "free" && showUpgradeGate && !dismissed && (
          <div
            className="monitor-gate"
            style={{
              background: "#0d1117",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 12,
              maxWidth: 480,
              margin: "0 auto 20px",
              padding: "24px 24px 20px",
              position: "relative",
              textAlign: "center",
            }}
          >
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss monitor upgrade gate"
              style={{
                position: "absolute",
                top: 12,
                right: 12,
                width: 30,
                height: 30,
                borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.03)",
                color: "rgba(255,255,255,0.75)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X className="h-4 w-4" />
            </button>

            <div
              style={{
                width: 44,
                height: 44,
                margin: "0 auto 12px",
                borderRadius: 12,
                border: "1px solid rgba(0,229,160,0.22)",
                background: "rgba(0,229,160,0.1)",
                color: "#00e5a0",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Activity className="h-5 w-5" />
            </div>
            <h1 style={{ marginBottom: 8 }}>Monitor your AEO score over time</h1>
            <p style={{ marginBottom: 14 }}>
              Monitor is a Pro feature. Add URLs to track, get weekly or monthly score snapshots,
              and see your AI search visibility trend over time.
            </p>
            <ul className="monitor-gate-features" style={{ textAlign: "left", marginBottom: 14 }}>
              <li>Track up to 10 URLs</li>
              <li>Weekly or monthly automated rescans</li>
              <li>Score trend charts</li>
              <li>Category breakdown per scan</li>
            </ul>
            <UpgradeButton plan="pro" className="btn btn-primary">Upgrade to Pro</UpgradeButton>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              style={{
                marginTop: 10,
                background: "transparent",
                border: "none",
                color: "rgba(255,255,255,0.62)",
                fontSize: 13,
                textDecoration: "underline",
              }}
            >
              Maybe later &rarr;
            </button>
          </div>
        )}

        {!loading && !error && plan === "free" && showUpgradeGate && dismissed && (
          <div
            style={{
              marginBottom: 14,
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,0.08)",
              background: "rgba(255,255,255,0.03)",
              color: "rgba(255,255,255,0.72)",
              fontSize: 13,
            }}
          >
            Monitor is a Pro feature. Upgrade to track URLs over time. <a href="/pricing" style={{ color: "#00e5a0", fontWeight: 600, textDecoration: "none" }}>Upgrade</a>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="monitor-hero">
              <div>
                <span className="launch-eyebrow"><TrendingUp className="h-4 w-4" /> Score Monitor</span>
                <h1>Track your AEO score over time.</h1>
                <p>Add URLs to monitor. Scan manually or let automated rescans run weekly or monthly.</p>
              </div>
              <Link href="/dashboard" className="btn btn-secondary">Dashboard</Link>
            </div>

            <form className="monitor-add-form surface card-pad" onSubmit={handleAdd}>
              <div className="monitor-add-row">
                <div className="monitor-add-input-wrap">
                  <Globe className="h-4 w-4" />
                  <input
                    type="text"
                    value={addUrl}
                    onChange={(e) => setAddUrl(e.target.value)}
                    placeholder="https://yourwebsite.com"
                    disabled={addLoading}
                    aria-label="URL to monitor"
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={addLoading || !addUrl.trim()}
                >
                  {addLoading ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Adding...</>
                  ) : (
                    <><Plus className="h-4 w-4" /> Start Monitoring</>
                  )}
                </button>
              </div>
              {addError && <p className="monitor-add-error">{addError}</p>}
              <p className="monitor-add-hint">
                {currentPlanLimit === null ? "Unlimited URLs." : `Up to ${currentPlanLimit} URL${currentPlanLimit === 1 ? "" : "s"}.`} Scans run on your schedule or manually.
              </p>
            </form>

            {items.length === 0 ? (
              <div className="monitor-empty surface card-pad">
                <Globe className="h-8 w-8 monitor-empty-icon" />
                <strong>No URLs monitored yet</strong>
                <p>Add your first URL above to start tracking your AEO score over time.</p>
              </div>
            ) : (
              <div className="monitor-list">
                {items.map((item) => {
                  const isExpanded = expandedId === item.id;
                  const isScanning = scanningId === item.id;
                  const isDeleting = deletingId === item.id;
                  const { grade, cls } = item.latest_score != null
                    ? scoreGrade(item.latest_score)
                    : { grade: "-", cls: "" };
                  const history = historyMap[item.id];

                  return (
                    <div key={item.id} className={`monitor-row surface${isExpanded ? " monitor-row-expanded" : ""}`}>
                      {/* Main row */}
                      <div className="monitor-row-main">
                        <div className="monitor-row-identity">
                          <span className={`monitor-grade-badge ${cls}`}>{grade}</span>
                          <div className="monitor-row-url-block">
                            <strong className="monitor-row-url monitor-row-url-full">{item.url}</strong>
                            <strong className="monitor-row-url monitor-row-url-short" aria-hidden="true">{stripUrl(item.url)}</strong>
                            <span className="monitor-row-meta">
                              {item.last_scanned_at
                                ? `Last scanned ${formatDate(item.last_scanned_at)}`
                                : "Not scanned yet"}
                            </span>
                          </div>
                        </div>

                        <div className="monitor-row-score-block">
                          {item.latest_score != null && (
                            <span className="monitor-score-number">{item.latest_score}</span>
                          )}
                          {item.score_delta != null && item.score_delta !== 0 && (
                            <span className={`monitor-delta ${item.score_delta > 0 ? "monitor-delta-up" : "monitor-delta-down"}`}>
                              {item.score_delta > 0
                                ? <TrendingUp className="h-3.5 w-3.5" />
                                : <TrendingDown className="h-3.5 w-3.5" />}
                              {item.score_delta > 0 ? "+" : ""}{item.score_delta}
                            </span>
                          )}
                        </div>

                        <div className="monitor-freq-toggle">
                          <button
                            type="button"
                            className={item.frequency === "weekly" ? "active" : ""}
                            onClick={() => handleFreqChange(item.id, "weekly")}
                            aria-pressed={item.frequency === "weekly"}
                          >
                            Weekly
                          </button>
                          <button
                            type="button"
                            className={item.frequency === "monthly" ? "active" : ""}
                            onClick={() => handleFreqChange(item.id, "monthly")}
                            aria-pressed={item.frequency === "monthly"}
                          >
                            Monthly
                          </button>
                        </div>

                        <div className="monitor-row-actions">
                          <button
                            type="button"
                            className="btn btn-secondary monitor-scan-btn"
                            onClick={() => handleScan(item.id)}
                            disabled={isScanning || isDeleting}
                            title="Run a new scan now"
                          >
                            {isScanning
                              ? <><Loader2 className="h-4 w-4 animate-spin" /><span className="monitor-btn-label"> Scanning</span></>
                              : <><RefreshCw className="h-4 w-4" /><span className="monitor-btn-label"> Scan Now</span></>}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => handleToggleExpand(item.id)}
                            aria-expanded={isExpanded}
                            title={isExpanded ? "Collapse" : "Show history"}
                          >
                            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            <span className="monitor-btn-label">History</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger monitor-delete-btn"
                            onClick={() => handleDelete(item.id)}
                            disabled={isDeleting || isScanning}
                            title="Remove from monitoring"
                          >
                            {isDeleting
                              ? <Loader2 className="h-4 w-4 animate-spin" />
                              : <Trash2 className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Expanded history panel */}
                      {isExpanded && (
                        <div className="monitor-history-panel">
                          <div className="monitor-chart-wrap">
                            <p className="monitor-chart-label">
                              Score history{history?.status === "ready" && history.snapshots.length > 0
                                ? ` - last ${history.snapshots.length} ${history.snapshots.length === 1 ? "scan" : "scans"}`
                                : ""}
                            </p>
                            {history?.status === "ready" ? (
                              <MonitorScoreHistory snapshots={history.snapshots} />
                            ) : history?.status === "error" ? (
                              <>
                                <p role="alert">Could not load score history.</p>
                                <button type="button" className="btn btn-secondary" style={{ outlineColor: "#00e5a0", outlineOffset: 3 }}
                                  onClick={() => refreshHistory(item.id)}>
                                  Retry history
                                </button>
                              </>
                            ) : (
                              <div className="monitor-chart-loading" role="status">
                                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                                <span className="sr-only">Loading score history</span>
                              </div>
                            )}
                          </div>

                          {item.latest_category_scores && Object.keys(item.latest_category_scores).length > 0 && (
                            <div className="monitor-cat-grid">
                              <p className="monitor-cat-label">Latest category scores</p>
                              <div className="monitor-cat-rows">
                                {Object.entries(item.latest_category_scores).map(([key, val]) => (
                                  <div key={key} className="monitor-cat-row">
                                    <span>{CATEGORY_LABELS[key] ?? key}</span>
                                    <span className="monitor-cat-score">{val}</span>
                                    <div className="monitor-cat-bar">
                                      <span style={{ width: `${val}%` }} />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      <SiteFooter />
    </main>
  );
}
