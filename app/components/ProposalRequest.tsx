"use client";

import { useRef, useState } from "react";
import { requestMessage } from "@/lib/proposal-request";
import ServiceCtaLink from "./ServiceCtaLink";
import styles from "./ProposalRequest.module.css";

export default function ProposalRequest({ topics }: { topics: string[] }) {
  const choices = useRef<HTMLFieldSetElement>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const selected = topics.filter(topic => chosen.includes(topic));
  const message = requestMessage(selected);
  return (
    <div className={styles.request}>
      <details onToggle={event => { if (!event.currentTarget.open) setChosen([]); }}>
        <summary>Draft a proposal request</summary>
        <p>Choose topics from the findings above for a site you manage. Only the preview text will fill the form in this tab. Your report and URL stay here.</p>
        <fieldset ref={choices}>
          <legend>What should we review?</legend>
          {topics.map(topic => (
            <label key={topic}>
              <input type="checkbox" checked={selected.includes(topic)} onChange={event => {
                const checked = event.target.checked;
                setChosen(prev => checked ? [...prev, topic] : prev.filter(item => item !== topic));
              }} />
              {topic}
            </label>
          ))}
        </fieldset>
        {message && <div className={styles.preview}>
          <strong>Request preview</strong>
          <p>{message}</p>
          <button type="button" onClick={() => {
            setChosen([]);
            choices.current?.querySelector("input")?.focus();
          }}>Clear selection</button>
        </div>}
        <p role="status">{message ? "Edit your request on the next page. Nothing has been sent." : "Select a topic to preview your request."}</p>
      </details>
      <ServiceCtaLink placement="report" selected={selected} />
    </div>
  );
}
