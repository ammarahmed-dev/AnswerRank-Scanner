"use client";

import { useState } from "react";
import { repairs, review, scopes, type Review } from "../../lib/proposal-review";
import { SERVICE_ENGAGEMENTS } from "../../lib/service-enquiry";

const empty: Review = { received: false, authorized: false, scope: "", findings: [], checked: false };

export default function ProposalReview() {
  const [input, set] = useState(empty);
  const result = review(input);
  return (
    <details className="surface proposal-review">
      <summary>Prepare a service proposal</summary>
      <p>Use only requests received through an enquiry. Never prospect from scan history. Nothing here is saved or sent. Reset between enquiries.</p>
      <label><input type="checkbox" autoComplete="off" checked={input.received}
        onChange={e => set({ ...empty, received: e.target.checked })} />
        I confirmed receipt of a request for implementation help.</label>
      {input.received && <label><input type="checkbox" autoComplete="off" checked={input.authorized}
        onChange={e => set({ ...empty, received: true, authorized: e.target.checked })} />
        I verified the requester manages one site and confirmed the platform and public pages in scope.</label>}
      {input.authorized && <>
        <fieldset>
          <legend>Smallest scope that fits the request</legend>
          {SERVICE_ENGAGEMENTS.map(({ value, label }) => {
            const scope = value === "unsure" ? "" : value;
            return <label key={value}><input type="radio" name="proposal-scope" autoComplete="off"
              checked={input.scope === scope} onChange={() => set({ ...input, scope, findings: [], checked: false })} />
              <span>{scope ? <><strong>{label}</strong> — {scopes[scope]}</> : "Unclear or outside these limits"}</span></label>;
          })}
        </fieldset>
        {input.scope && <fieldset>
          <legend>Findings reproduced on the agreed pages</legend>
          {repairs.map(([name, free], i) => <label key={name}>
            <input type="checkbox" autoComplete="off" checked={input.findings.includes(i)}
              onChange={e => set({ ...input, checked: false, findings: e.target.checked
                ? [...input.findings, i] : input.findings.filter(id => id !== i) })} />
            <span><strong>{name}</strong> — {free}</span>
          </label>)}
        </fieldset>}
        {!!input.findings.length && <label><input type="checkbox" autoComplete="off" checked={input.checked}
          onChange={e => set({ ...input, checked: e.target.checked })} />
          I checked scope limits, capacity, delivery hours, support, external costs and expected contribution.</label>}
      </>}
      <p role="status">{result.hold ?? "Draft ready for owner review. Nothing sent."}</p>
      {result.draft && <textarea aria-label="Internal proposal draft" readOnly rows={12} value={result.draft} />}
      <button className="btn btn-secondary" type="button" onClick={() => set(empty)}>Reset review</button>
    </details>
  );
}
