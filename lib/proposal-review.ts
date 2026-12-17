import { SERVICE_ENGAGEMENTS } from "./service-enquiry";

export const scopes = {
  fixes: "Up to 3 technical or template fixes, deployed checks and written handover",
  "key-pages": "Foundation review, coordinated work across up to 3 existing priority pages and a roadmap",
  ongoing: "Requested monthly work with up to 2 existing-page improvements per cycle and a change log",
};

export const repairs = [
  ["Empty page title", "Set a descriptive title in the page settings.", "Correct the title field or its template fallback.", "Inspect the published title and a second page using the same template if applicable."],
  ["Empty meta description", "Write a summary that matches the page.", "Connect the approved summary to the description field.", "Check the published HTML for the intended description."],
  ["Blank FAQ answer in markup", "Match the answer to visible text or omit the incomplete entry.", "Correct the FAQ mapping and exclude incomplete pairs.", "Rerun the FAQ validator and compare with the visible answers."],
  ["Broken internal link", "Replace the link with the correct public destination.", "Update the affected link or shared template.", "Follow the published link and confirm the intended page loads."],
] as const;

export type Review = {
  received: boolean;
  authorized: boolean;
  scope: keyof typeof scopes | "";
  findings: number[];
  checked: boolean;
};

export function review(input: Review) {
  if (!input.received) return { hold: "Wait for a confirmed request. A scan alone is insufficient." };
  if (!input.authorized) return { hold: "Verify site authority, platform and page scope." };
  const scope = input.scope;
  const offer = SERVICE_ENGAGEMENTS.find(item => item.value === scope);
  if (!scope || !offer) return { hold: "Clarify the smallest suitable scope with the requester." };
  const items = repairs.filter((_, i) => input.findings.includes(i));
  if (!items.length) return { hold: "No reproduced finding selected. Omit unverified work." };
  if (items.length > (scope === "ongoing" ? 2 : 3)) return { hold: "Narrow the work before drafting. Keep remaining items separate." };
  if (!input.checked) return { hold: "Review the effort and contribution for this scope." };

  const steps = items.map(([finding, free, work, test], i) =>
    [`${i + 1}. ${finding}`, "Free repair — " + free, "Proposed work — " + work, "Verification — " + test].join("\n"));
  return { draft: [
    "Internal draft • " + offer.label,
    "One website. " + scopes[scope] + ".",
    ...steps,
    "Before work starts, agree the affected pages or templates, access, content approval and deployment checks. Additional work requires separate agreement. Rankings and AI citations cannot be guaranteed.",
    "Owner review required — add page evidence, exclusions, quote and timing privately before approval.",
  ].join("\n\n") };
}
