import { SERVICES_PATH } from "@/lib/service-enquiry";
import type { SchemaCheckResult } from "@/lib/schema-check-core";

export default function SchemaRepairHelp({ result, focus }: {
  result: SchemaCheckResult;
  focus: "faq" | "all";
}) {
  const syntax = result.blocks.some(block => !block.valid);
  const missing = result.entities.some(entity =>
    entity.rulesChecked === true && entity.missingRequired.length > 0 &&
    (focus === "all" || entity.type === "FAQPage")
  );
  if (!syntax && !missing) return null;

  return (
    <aside className="surface p-4 space-y-3" aria-label="Schema repair options">
      <h3 className="font-semibold">Fix and retest</h3>
      <p>{syntax
        ? "Start with the invalid block above. Check its commas, quotes and brackets in the code that generates it. A broken block can hide other declarations."
        : focus === "faq"
          ? "Check the question and answer fields above against the visible FAQ. If a CMS field is empty, fill it in or omit the incomplete pair from the markup."
          : "Find the flagged declaration in the page or template. Add the missing fields only when they match the visible content. Otherwise review whether the type fits."}</p>
      <p>After publishing, check this URL again. If you changed a shared template, test a second page that uses it.</p>
      <details>
        <summary className="cursor-pointer font-semibold">Want us to fix the template?</summary>
        <p className="my-3">Our Fixes Sprint covers up to three agreed technical or template fixes on one site, with live checks and a written handover. This is a separate SEO/GEO service. To request a proposal, include the public page, your platform and the issue above. We won’t attach your results.</p>
        <a className="underline" href={SERVICES_PATH + "#scope"} referrerPolicy="no-referrer">View implementation pricing and scope</a>
      </details>
    </aside>
  );
}
