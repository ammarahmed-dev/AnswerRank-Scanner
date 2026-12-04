"use client";

import { useState } from "react";
import { schemaRepairExamples } from "@/lib/schema-repair-examples";

export default function SchemaRepairExamples({ hasCode, onLoad, disabled }: { hasCode: boolean; onLoad: (code: string) => void; disabled: boolean }) {
  const [pending, setPending] = useState<{ code: string; label: string } | null>(null);
  function load(code: string, label: string) {
    if (hasCode) {
      setPending({ code, label });
      requestAnimationFrame(() => document.getElementById("schema-replace-prompt")?.focus());
    }
    else onLoad(code);
  }
  return (
    <section id="schema-repair-examples" className="llms-tool-faq min-w-0" aria-labelledby="schema-repair-heading">
      <h2 id="schema-repair-heading">Try a broken example, repair it and retest</h2>
      <p>These original fictional examples run in the same local checker as your code. Open a case, inspect the change, then load either version and press Check pasted JSON-LD. No automatic fixes are applied to your input.</p>
      {pending && <div id="schema-replace-prompt" tabIndex={-1} role="region" aria-label="Replace editor code" className="surface p-4 my-4">
        <p>Replace your current editor contents with {pending.label}? Your current code and findings will be discarded.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-secondary" disabled={disabled} onClick={() => { onLoad(pending.code); setPending(null); }}>Replace editor code</button>
          <button type="button" className="btn btn-secondary" onClick={() => setPending(null)}>Keep my code</button>
        </div>
      </div>}
      {schemaRepairExamples.map(example => <details key={example.id} id={`repair-${example.id}`} className="my-6 min-w-0">
        <summary className="cursor-pointer font-bold">{example.title}</summary>
        <p className="my-3">{example.problem}</p>
        <h3>Broken input</h3>
        <pre className="report-code-block" aria-label={`${example.title}: broken JSON-LD`}><code>{example.broken}</code></pre>
        <button type="button" className="btn btn-secondary max-w-full whitespace-normal" disabled={disabled} onClick={() => load(example.broken, `the broken example: ${example.title}`)}>Load broken input</button>
        <h3>Repair and expected result</h3>
        <p>{example.repair}</p>
        <pre className="report-code-block" aria-label={`${example.title}: repaired JSON-LD`}><code>{example.fixed}</code></pre>
        <button type="button" className="btn btn-secondary max-w-full whitespace-normal" disabled={disabled} onClick={() => load(example.fixed, `the repaired example: ${example.title}`)}>Load repaired input</button>
        <p className="my-3"><a href={example.source} target="_blank" rel="noopener noreferrer">{example.sourceLabel}</a></p>
      </details>)}
      <p>Example repairs address the stated issue only. Check real names, URLs and visible content before publishing. Selected-field checks do not expand contexts, generally inspect nested entities, establish search eligibility or prove AI citations. Use a broader validator and retest the published URL.</p>
    </section>
  );
}
