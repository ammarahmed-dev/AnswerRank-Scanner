"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, AlertTriangle, Loader2, Tags, XCircle } from "lucide-react";
import { resolveMetaPreviewImage } from "@/lib/meta-preview";
import { SERVICES_PATH } from "@/lib/service-enquiry";
import styles from "../schema-checker/SchemaRepairHelp.module.css";
import type { MetaReport } from "@/lib/meta-check";

const CLIENT_STORAGE_KEY = "aeocheck_client_id_v1";

type Result = MetaReport & { url: string; fetchedUrl?: string };

function getClientId(): string | undefined {
  try {
    const stored = localStorage.getItem(CLIENT_STORAGE_KEY);
    const next = stored || crypto.randomUUID();
    localStorage.setItem(CLIENT_STORAGE_KEY, next);
    return next;
  } catch {
    return undefined;
  }
}

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);
const host = (url: string) => { try { return new URL(url).hostname; } catch { return url; } };

export default function MetaTagChecker() {
  const [url, setUrl] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || state === "loading") return;
    setState("loading");
    setError("");
    setResult(null);
    setImageFailed(false);
    try {
      const res = await fetch("/api/tools/meta-tag-checker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, clientId: getClientId() }),
      });
      const data = (await res.json()) as Partial<Result> & { error?: string };
      if (!res.ok || !data.checks) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setState("error");
        return;
      }
      setResult(data as Result);
      setState("done");
    } catch {
      setError("Network error. Please check your connection and try again.");
      setState("error");
    }
  }

  const v = result?.values;
  const previewImage = v ? resolveMetaPreviewImage(v.ogImage, result?.fetchedUrl, v.baseHref) : null;
  const previewHost = result?.fetchedUrl ? host(result.fetchedUrl) : "Fetched host unavailable";
  const fails = result?.checks.filter((c) => c.status === "fail").length ?? 0;
  const warns = result?.checks.filter((c) => c.status === "warn").length ?? 0;

  return (
    <div className="surface llms-tool">
      <form className="llms-tool-form" onSubmit={check}>
        <label className="hero-input-wrap">
          <Tags className="h-5 w-5" aria-hidden="true" />
          <input type="text" inputMode="url" placeholder="https://yourwebsite.com/a-page" aria-label="Page URL" value={url} onChange={(e) => setUrl(e.target.value)} />
        </label>
        <button type="submit" className="btn btn-primary" disabled={state === "loading" || !url.trim()}>
          {state === "loading" ? <><Loader2 className="h-4 w-4 animate-spin" /> Checking...</> : "Check meta tags"}
        </button>
      </form>

      {state === "error" && <p role="alert" className="llms-tool-error">{error}</p>}

      {state === "done" && result && v && (
        <div className="llms-tool-result meta-tool-result">
          <div className={`crawler-verdict crawler-verdict-${fails ? "bad" : warns ? "warn" : "good"}`}>
            <strong>{fails} problem{fails === 1 ? "" : "s"}, {warns} warning{warns === 1 ? "" : "s"}</strong>
            <p className="crawler-verdict-meta">Requested page: {result.url}</p>
            <p className="crawler-verdict-meta">Fetched page: {result.fetchedUrl ?? "Unavailable in this response"}</p>
            <p className="crawler-verdict-meta">HTML meta inspection only: repeated generic robots and Googlebot tags are checked. HTTP X-Robots-Tag headers, other crawler-specific tags, robots.txt access and actual indexing are not verified.</p>
          </div>

          <div className="meta-previews">
            <div className="meta-serp" aria-label="Illustrative search result preview">
              <span className="meta-serp-url">{previewHost}</span>
              <span className="meta-serp-title">{clip(v.title || "(no title)", 60)}</span>
              <span className="meta-serp-desc">{clip(v.description || "No meta description. Search engines will pick text from the page.", 160)}</span>
            </div>
            <div className="meta-card" aria-label="Illustrative social card preview">
              {previewImage && !imageFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewImage} alt="" referrerPolicy="no-referrer" onError={() => setImageFailed(true)} />
              ) : (
                <div className="meta-card-empty">{v.ogImage ? (previewImage ? "og:image could not be loaded" : "Image preview unavailable") : "No og:image"}</div>
              )}
              <div className="meta-card-body">
                <span>{previewHost}</span>
                <strong>{clip(v.ogTitle || v.title || "(no title)", 70)}</strong>
                <span>{clip(v.ogDescription || v.description || "", 110)}</span>
              </div>
            </div>
          </div>

          {v.ogImage && (
            <div className="crawler-verdict meta-image-source">
              <p className="crawler-verdict-meta">og:image value: {v.ogImage}</p>
              <p className="crawler-verdict-meta">Preview image URL: {previewImage ?? "Unavailable: an HTTP(S) image URL without credentials could not be resolved from this response."}</p>
              <p className="crawler-verdict-meta">Image references use the fetched page and its first base href, when available. Older responses without a fetched source can preview absolute HTTP(S) URLs only. CSP, rendered changes and platform image selection are not reproduced. Loading here does not prove a social platform can fetch or display the image.</p>
            </div>
          )}

          <ul className="extract-list">
            {result.checks.map((c) => (
              <li key={c.id} className={c.status === "pass" ? "is-allowed" : c.status === "fail" ? "is-blocked" : "sitemap-warn"}>
                <div className="extract-head">
                  {c.status === "pass" ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : c.status === "fail" ? <XCircle className="h-4 w-4" aria-hidden="true" /> : <AlertTriangle className="h-4 w-4" aria-hidden="true" />}
                  <strong>{c.label}</strong>
                </div>
                <p className="extract-text">{c.detail}</p>
              </li>
            ))}
          </ul>

          {result.checks.some(check => check.id === "canonical_multiple") && (
            <aside className={styles.panel} aria-label="Canonical repair options">
              <h3>Fix and retest the canonical links</h3>
              <p>Compare the links in the published head with the URL you intend to keep. For example, a theme may point to the homepage while an SEO plugin points to the article. Check which setting generates each link before removing a duplicate.</p>
              <p>Keep one intended canonical link, publish and check this URL again. Test a second page on the same template to catch a hard-coded URL.</p>
              <p>This check excludes HTTP Link headers and changes made by JavaScript. It cannot tell which URL Google chose. <a href="https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls" referrerPolicy="no-referrer">Google’s canonical guidance</a></p>
              <details>
                <summary>Need help with a shared template?</summary>
                <p>Review the Fixes Sprint if you want implementation help. No results are attached.</p>
                <a href={SERVICES_PATH + "#scope"} referrerPolicy="no-referrer">Review scope and pricing</a>
              </details>
            </aside>
          )}

          <div className="llms-tool-cta">
            <p>The scan adds 25 readiness checks. Metadata and illustrative previews do not prove indexing, rankings or AI citations.</p>
            <Link href="/#scanner" className="btn btn-primary">Run a free AEO scan</Link>
          </div>
        </div>
      )}
    </div>
  );
}
