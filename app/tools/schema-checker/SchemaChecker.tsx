"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, CircleHelp, Code2, Loader2, XCircle } from "lucide-react";
import { checkPastedSchema, SCHEMA_PASTE_MAX_LENGTH } from "@/lib/schema-paste";
import { canOfferScannerDraft, prepareScannerDraft } from "@/lib/scanner-handoff";
import { compareFaqChecks, type UrlCheck as Result } from "@/lib/faq-retest";
import { schemaCheckSummary } from "@/lib/schema-check-summary";
import SchemaRepairHelp from "./SchemaRepairHelp";
import SchemaRepairExamples from "./SchemaRepairExamples";

const CLIENT_STORAGE_KEY = "aeocheck_client_id_v1";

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

export default function SchemaChecker({ focus = "all", initialCode, localOnly = false }: { focus?: "all" | "faq"; initialCode?: string; localOnly?: boolean }) {
  const [mode, setMode] = useState<"url" | "paste">(localOnly || initialCode !== undefined ? "paste" : "url");
  const [code, setCode] = useState(initialCode ?? "");
  const [url, setUrl] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [exampleEpoch, setExampleEpoch] = useState(0);

  const [comparison, setComparison] = useState<ReturnType<typeof compareFaqChecks>>(null);

  function resetResult() {
    setComparison(null);
    setResult(null);
    setError("");
    setState("idle");
  }

  function switchMode(next: "url" | "paste") {
    if (next === mode) return;
    setMode(next);
    setCode("");
    setExampleEpoch(value => value + 1);
    resetResult();
  }

  const editor = useRef<HTMLTextAreaElement>(null);
  const sourceNote = useRef<HTMLParagraphElement>(null);
  const feedback = useRef<HTMLElement>(null);
  const editButton = mode === "paste" && (
    <button type="button" className="btn btn-secondary schema-edit-code" onClick={() => {
      editor.current?.focus({ preventScroll: true });
      editor.current?.scrollIntoView({ block: "center", behavior: "instant" });
    }}>Return to code</button>
  );

  function checkCode(e: React.FormEvent) {
    e.preventDefault();
    resetResult();
    try {
      setResult({ ...checkPastedSchema(code), url: "" });
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not inspect this input.");
      setState("error");
    }
    // Each explicit check can replace the feedback, even on a repeated error.
    requestAnimationFrame(() => {
      const target = feedback.current;
      if (!target) return;
      target.focus({ preventScroll: true });
      // Keep the source disclosure visible when it fits above the action.
      const source = sourceNote.current;
      const action = target.nextElementSibling;
      const fits = source && action &&
        action.getBoundingClientRect().bottom - source.getBoundingClientRect().top < window.innerHeight - 160;
      (fits ? source : target).scrollIntoView({ block: "start", behavior: "instant" });
    });
  }

  function loadExample() {
    setExampleEpoch(value => value + 1);
    setCode(JSON.stringify(focus === "faq" ? {
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: [{ "@type": "Question", name: "How do I retest a change?", acceptedAnswer: { "@type": "Answer", text: "Publish the page and check its URL again." } }],
    } : {
      "@context": "https://schema.org", "@graph": [
        { "@type": "Organization", "@id": "https://example.com/#organization", name: "Example organization" },
        { "@type": "Recipe", name: "Example of an unassessed type" },
      ],
    }, null, 2));
    resetResult();
  }

  function downloadCode() {
    const href = URL.createObjectURL(new Blob([code], { type: "application/ld+json" }));
    const link = document.createElement("a");
    link.href = href;
    link.download = "schema.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  async function check(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || state === "loading") return;
    setComparison(null);
    setState("loading");
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/tools/schema-checker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, clientId: getClientId() }),
      });
      const data = (await res.json()) as Partial<Result> & { error?: string };
      if (!res.ok || !data.blocks) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setState("error");
        return;
      }
      if (focus === "faq") setComparison(compareFaqChecks(result, data as Result));
      setResult(data as Result);
      setState("done");
    } catch {
      setError("Network error. Please check your connection and try again.");
      setState("error");
    }
  }

  const templateBlocks = mode === "url" ? result?.templateBlocks ?? 0 : 0;
  const invalid = result?.blocks.filter((b) => !b.valid) ?? [];
  const faqEntities = result?.entities.filter((entity) => entity.type === "FAQPage") ?? [];
  const shownEntities = focus === "faq" ? faqEntities : result?.entities ?? [];
  const faqNeedsFixes = faqEntities.some((entity) => entity.missingRequired.length > 0);
  const directPage = mode === "url" && result?.destinationChanged === false;
  const scannerDraft = focus === "faq" && directPage && !localOnly && result &&
    faqEntities.length > 0 && !invalid.length && !faqNeedsFixes &&
    faqEntities.every(entity => entity.rulesChecked === true) && canOfferScannerDraft(result.url)
    ? result.url : null;
  const summary = result ? schemaCheckSummary(result) : null;
  const tone = focus === "faq"
    ? !result || !faqEntities.length || invalid.length ? "bad" : faqNeedsFixes ? "warn" : "good"
    : summary?.tone ?? "warn";

  return (
    <div className="surface llms-tool">
      {!localOnly && <div className="flex flex-wrap gap-2 mb-4" aria-label="Schema input method">
        <button type="button" className="btn btn-secondary" aria-pressed={mode === "url"} disabled={state === "loading"} onClick={() => switchMode("url")}>Page URL</button>
        <button type="button" className="btn btn-secondary" aria-pressed={mode === "paste"} disabled={state === "loading"} onClick={() => switchMode("paste")}>Paste JSON-LD</button>
      </div>}
      {mode === "paste" ? (
        <form onSubmit={checkCode} className="schema-paste-form">
          <label htmlFor={`schema-code-${focus}`}>JSON-LD code</label>
          <p id={`schema-code-help-${focus}`}>Copy the JSON inside your application/ld+json script, without HTML or script tags. This input is checked in your browser: no upload, storage, context fetching or code execution. Limits: 100,000 characters, 64 nesting levels and 2,000 JSON values.</p>
          <textarea ref={editor} id={`schema-code-${focus}`} aria-describedby={`schema-code-help-${focus}`} value={code} maxLength={SCHEMA_PASTE_MAX_LENGTH} spellCheck={false} autoComplete="off" rows={12} onChange={(e) => { setCode(e.target.value); resetResult(); }} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-primary" disabled={!code.trim()}>Check pasted JSON-LD</button>
            <button type="button" className="btn btn-secondary" onClick={loadExample}>Load example</button>
            <button type="button" className="btn btn-secondary" disabled={!code} onClick={() => { setCode(""); setExampleEpoch(value => value + 1); resetResult(); }}>Clear code</button>
            <button type="button" className="btn btn-secondary" disabled={!code || state !== "done" || !!invalid.length} onClick={downloadCode}>Download JSON</button>
          </div>
          <p>Edit the code and check again to retest. Download preserves your input, including any remaining field issues; it does not certify validity. After publishing, check the page URL and compare with visible content.</p>
          {focus === "all" && <p>The example intentionally omits Organization.url and includes an unassessed Recipe. Add the organization’s real URL and retest; use a broader validator for Recipe.</p>}
        </form>
      ) : <form className="llms-tool-form" onSubmit={check}>
        <label className="hero-input-wrap">
          <Code2 className="h-5 w-5" aria-hidden="true" />
          <input
            type="text"
            inputMode="url"
            placeholder="https://yourwebsite.com/a-page"
            aria-label="Page URL"
            value={url}
            disabled={state === "loading"}
            onChange={(e) => { setUrl(e.target.value); resetResult(); }}
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={state === "loading" || !url.trim()}>
          {state === "loading" ? <><Loader2 className="h-4 w-4 animate-spin" /> Checking...</> : focus === "faq" ? "Check FAQ schema" : "Check schema"}
        </button>
      </form>}

      {state === "error" && <>
        <p role="alert" className="llms-tool-error">
          {mode === "paste" ? <span ref={feedback} tabIndex={-1} className="schema-feedback">{error}</span> : error}
        </p>
        {editButton}
      </>}

      {state === "done" && result && (
        <div className="llms-tool-result">
          {mode === "paste" && <p ref={sourceNote} className="schema-paste-source">Source: pasted JSON-LD (one input block), not a fetched page. Pointers refer to this input. Page content and deployed markup are unverified.</p>}
          <div className={`crawler-verdict crawler-verdict-${tone}`}>
            <strong {...(mode === "paste" ? { ref: feedback, tabIndex: -1, className: "schema-feedback" } : {})}>
              {templateBlocks > 0 && !result.blocks.length ? "JSON-LD found only inside HTML templates" : focus === "faq"
                ? !result.blocks.length
                  ? "No JSON-LD blocks found"
                  : !faqEntities.length
                    ? invalid.length ? "FAQ check incomplete: invalid JSON" : "No FAQPage JSON-LD found"
                    : invalid.length
                      ? "FAQPage found, but some JSON-LD blocks are invalid"
                      : faqNeedsFixes
                        ? "FAQPage found. Review the inline question or answer fields"
                        : `${faqEntities.length} FAQPage declaration${faqEntities.length === 1 ? "" : "s"} found with required fields`
                : summary?.title}
            </strong>
            {editButton}
            {mode === "url" && !directPage && (
              <p className="crawler-verdict-meta">
                {result.destinationChanged
                  ? "This URL redirected. The findings describe the destination page."
                  : "The fetched destination is unconfirmed."}
                {" "}Open the intended public page and check its final URL directly before changing markup.
                {focus === "faq" && " To compare counts, check that URL twice without a redirect."}
              </p>
            )}
            {templateBlocks > 0 && (
              <p className="crawler-verdict-meta">
                Excluded {templateBlocks} JSON-LD {templateBlocks === 1 ? "script" : "scripts"} inside <code>&lt;template&gt;</code>. Block numbers count only scripts outside templates.
                {" "}Check whether JavaScript inserts the markup into the rendered page before adding another copy. If it belongs in the source HTML, publish it outside the template and retest this URL.
              </p>
            )}
            {focus === "faq" ? (
              <>
                <p>{faqEntities.length
                  ? "Use nonblank text for each name and answer. Compare with the visible FAQ, then retest. Linked references and custom contexts need manual review."
                  : invalid.length
                    ? "Invalid JSON can hide FAQPage markup. Fix the syntax in the flagged block, then retest before adding another FAQ."
                    : `${mode === "paste" ? "The pasted input" : "The page"} may contain other JSON-LD types, but no FAQPage declaration was detected.`}</p>
                {directPage && !comparison && <p className="crawler-verdict-meta">Check the same URL again in this tab to compare results. Editing the URL or switching modes clears the comparison.</p>}
                <p className="crawler-verdict-meta">This is a JSON-LD field check, not a full schema.org validation or a Google rich-result eligibility test.</p>
              </>
            ) : (
              <>
                <p>{`JSON syntax: ${result.blocks.filter((block) => block.valid).length} of ${result.blocks.length} blocks parsed.`}</p>
                <p className="schema-check-coverage">{`Field checklists applied to ${summary?.checked} of ${result.entities.length} extracted top-level/@graph type declarations.`}</p>
                <p className="crawler-verdict-meta">Nested entities are not generally inspected. FAQPage question and answer fields have specific checks.</p>
                {result.types.length > 0 && <p>{result.types.join(", ")}</p>}
                <p className="crawler-verdict-meta">Checks JSON syntax and selected field presence only. Property value types, context expansion, visible-content accuracy and Google rich-result eligibility are not verified.</p>
                {!result.blocks.length && <p className="crawler-verdict-meta">Microdata, RDFa or markup added after the fetched HTML may still exist.</p>}
                {result.suggestions.map((s) => <p key={s} className="crawler-verdict-meta">{s}</p>)}
              </>
            )}
          </div>

          {comparison && (
            <section className="crawler-verdict" aria-label="FAQ retest comparison" aria-live="polite">
              <h3>Same URL · before → now</h3>
              <p>FAQPage declarations <span className="whitespace-nowrap">{comparison.before.found} → {comparison.after.found}</span></p>
              <p>With field issues <span className="whitespace-nowrap">{comparison.before.flagged} → {comparison.after.flagged}</span></p>
              {comparison.before.entries !== null && comparison.after.entries !== null && (
                <p>mainEntity entries <span className="whitespace-nowrap">{comparison.before.entries} → {comparison.after.entries}</span> (includes references and malformed items)</p>
              )}
              <p>Invalid blocks <span className="whitespace-nowrap">{comparison.before.invalid} → {comparison.after.invalid}</span></p>
              <p className="crawler-verdict-meta">{comparison.note}</p>
            </section>
          )}

          {invalid.length > 0 && (
            <ul className="extract-list">
              {invalid.map((b) => (
                <li key={b.index} className="is-blocked">
                  <div className="extract-head"><XCircle className="h-4 w-4" aria-hidden="true" /><strong>Block {b.index} is not valid JSON</strong></div>
                  <p className="extract-issue">{b.error}</p>
                </li>
              ))}
            </ul>
          )}

          {shownEntities.length > 0 && (
            <ul className="extract-list">
              {shownEntities.map((e, i) => {
                const assessed = focus === "faq" || e.rulesChecked === true;
                const ok = e.missingRequired.length === 0;
                return (
                  <li key={`${e.type}-${i}`} className={assessed ? ok ? "is-allowed" : "is-blocked" : undefined}>
                    <div className="extract-head">
                      {!assessed ? <CircleHelp className="h-4 w-4" aria-hidden="true" /> : ok ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <XCircle className="h-4 w-4" aria-hidden="true" />}
                      <strong>{e.type}</strong>
                    </div>
                    <p className="extract-text schema-source-location">
                      {e.source ? <>Source: JSON-LD block {e.source.block}{e.source.pointer === undefined
                        ? " · path unavailable"
                        : <> · <code className="break-all">{e.source.pointer || '"" (root)'}</code></>}</>
                        : "Source location unavailable in this response."}
                    </p>
                    {!assessed && <p className="extract-text">No field checklist is available for this type. Its properties were not assessed.</p>}
                    {assessed && e.missingRequired.length > 0 && <p className="extract-issue">{e.type === "FAQPage" && e.missingRequired[0] !== "mainEntity" ? "Inline FAQ check" : focus === "faq" ? "Missing required" : "Missing checked fields"}: {e.missingRequired.join(", ")}</p>}
                    {assessed && e.missingRecommended.length > 0 && <p className="extract-text">Optional fields to review: {e.missingRecommended.join(", ")}</p>}
                    {assessed && ok && e.missingRecommended.length === 0 && <p className="extract-text">All fields in this tool&apos;s checklist are present.</p>}
                  </li>
                );
              })}
            </ul>
          )}

          {directPage && !localOnly && <SchemaRepairHelp result={result} focus={focus} />}
          <div className="llms-tool-cta">
            <p>{scannerDraft
              ? "Review the same page for crawlability, metadata and content. Open the scanner in this tab to prefill the URL, then review it before starting a scan."
              : localOnly
              ? "For broader vocabulary checks use Schema Markup Validator, or Google’s Rich Results Test for supported search features. After publishing, compare the markup with visible page content."
              : focus === "faq"
              ? "FAQPage markup does not create a Google FAQ rich result. For wider crawlability, metadata, and content checks, try the AEO readiness scan."
              : "For broader vocabulary checks use Schema Markup Validator, or Google’s Rich Results Test for supported search features. The AEO scan adds 25 readiness checks; a score does not prove AI citations."}</p>
            {(focus === "all" || localOnly) && <p><a href="https://validator.schema.org/">Schema Markup Validator</a>{" · "}<a href="https://search.google.com/test/rich-results">Google Rich Results Test</a></p>}
            {!localOnly && (
              <Link href="/#scanner" className="btn btn-primary"
                onNavigate={scannerDraft ? () => prepareScannerDraft(scannerDraft) : undefined}>
                {scannerDraft ? "Use URL in scanner" : "Run a free AEO scan"}
              </Link>
            )}
          </div>
        </div>
      )}
      {!localOnly && focus === "all" && <SchemaRepairExamples key={exampleEpoch} hasCode={!!code} disabled={state === "loading"} onLoad={(example) => {
        setMode("paste");
        setCode(example);
        resetResult();
        requestAnimationFrame(() => document.getElementById("schema-code-all")?.focus());
      }} />}
    </div>
  );
}
