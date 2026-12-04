/** Original fictional fixtures. Repairs change only the issue described, not validator coverage. */
const json = (value: unknown) => JSON.stringify(value, null, 2);
const organization = { "@context": "https://schema.org", "@type": "Organization", name: "Example Workshop", url: "https://example.com/" };
const faq = (text: string) => ({
  "@context": "https://schema.org", "@type": "FAQPage",
  mainEntity: [{ "@type": "Question", name: "How do I retest a markup change?", acceptedAnswer: { "@type": "Answer", text } }],
});
const graph = (repaired: boolean) => ({ "@context": "https://schema.org", "@graph": [
  { "@type": "Organization", name: "Example Workshop", ...(repaired ? { url: "https://example.com/" } : {}) },
  { "@type": "Recipe", name: "Fictional workshop lunch" },
] });

export const schemaRepairExamples = [
  {
    id: "json-syntax", title: "Remove a trailing comma",
    problem: "A trailing comma after the last property prevents this whole input block from parsing. No type or field finding can be trusted until syntax is repaired.",
    repair: "Remove the comma before the closing brace. The repaired block parses and Organization has its checked fields. Optional suggestions may remain.",
    broken: json(organization).replace(/\n}$/, ",\n}"), fixed: json(organization),
    source: "https://www.w3.org/TR/json-ld11/", sourceLabel: "JSON-LD syntax specification",
  },
  {
    id: "faq-answer", title: "Restore an empty FAQ answer",
    problem: "The input parses, but the FAQPage question has an empty acceptedAnswer.text. The checker reports one question missing a name or answer text.",
    repair: "Restore the answer text that is also visible to readers. In this fictional example it is: Edit the draft, check it locally, publish it and check the page URL again. The checker cannot compare that answer with your real page.",
    broken: json(faq("")), fixed: json(faq("Edit the draft, check it locally, publish it and check the page URL again.")),
    source: "https://schema.org/FAQPage", sourceLabel: "FAQPage vocabulary",
  },
  {
    id: "graph-coverage", title: "Repair one graph entity, keep coverage honest",
    problem: "Organization at /@graph/0 is missing url from this tool's checklist. Recipe at /@graph/1 is extracted but has no field checklist here.",
    repair: "Add the organization's real URL in its source template. The repaired example adds only url to Organization. Recipe stays unassessed: a syntax pass or a repaired neighbor does not validate its properties.",
    broken: json(graph(false)), fixed: json(graph(true)),
    source: "https://schema.org/docs/validator.html", sourceLabel: "Broader Schema Markup Validator checks",
  },
] as const;
