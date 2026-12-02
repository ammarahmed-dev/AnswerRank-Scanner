"use client";

import { useState } from "react";
import SchemaChecker from "@/app/tools/schema-checker/SchemaChecker";

/** Explicit in-memory snapshot: form changes must never overwrite review edits. */
export default function GeneratedSchemaReview({ json, ready, focus = "all" }: {
  json: string;
  ready: boolean;
  focus?: "all" | "faq";
}) {
  const [snapshot, setSnapshot] = useState<string | null>(null);
  return (
    <section className="schema-generator-review" aria-label="Review generated JSON-LD">
      <h2>Check and edit before publishing</h2>
      <p>Open a local snapshot of the generated JSON-LD in the checker below. It checks syntax and selected fields, not full vocabulary validity, visible-content agreement, search eligibility or AI citations. Review edits do not change the generator fields or its HTML export.</p>
      {snapshot === null ? (
        <button type="button" className="btn btn-secondary" disabled={!ready} onClick={() => setSnapshot(json)}>Check and edit generated JSON-LD</button>
      ) : (
        <>
          <button type="button" className="btn btn-secondary" onClick={() => setSnapshot(null)}>Close review and discard edits</button>
          {snapshot !== json && <p role="status">Generator fields changed. This review keeps the earlier snapshot and your edits. To load current output, close the review and open it again.</p>}
          <SchemaChecker localOnly focus={focus} initialCode={snapshot} />
        </>
      )}
      <p>Nothing is uploaded by this local review. Download edited JSON from the checker, or use the generator&apos;s original HTML export. After publishing, test the page URL and compare the markup with visible facts.</p>
    </section>
  );
}
