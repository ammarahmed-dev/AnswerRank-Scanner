import type { Metadata } from "next";
import Link from "next/link";
import ServiceCta from "@/app/components/ServiceCta";
import SiteFooter from "@/app/components/SiteFooter";
import SiteHeader from "@/app/components/SiteHeader";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import SchemaChecker from "./SchemaChecker";

export const metadata: Metadata = buildPageMetadata({
  title: "Free Schema Markup Checker (JSON-LD) | AEOCheck",
  description:
    "Check a URL or paste JSON-LD locally. Inspect syntax, types and selected fields; edit, retest and download your JSON. Free, with no signup.",
  path: "/tools/schema-checker",
});

const faqs = [
  {
    q: "Can I check JSON-LD before publishing?",
    a: "Yes. Choose Paste JSON-LD and copy only the JSON inside the script, without HTML tags. The check runs in your browser without uploading or storing your code or fetching contexts. Load the example, edit a finding, check again and download your JSON. Each input is one block; pointers refer to that input. Limits are 100,000 characters, 64 nesting levels and 2,000 JSON values. This is a selected-field check, not full JSON-LD processing or a validity certificate. After publishing, check the URL and compare markup with visible content.",
  },
  {
    q: "How do I check the schema markup on my page?",
    a: "Enter a page URL, or choose Paste JSON-LD to inspect unpublished JSON code in your browser. The URL checker fetches the page, parses each JSON-LD block and lists the schema.org types it found, with selected field-presence checks for common types. Types without a built-in checklist are labelled unassessed. For FAQ-specific question and answer checks, use the linked FAQ schema validator.",
  },
  {
    q: "Is this a JSON-LD validator?",
    a: "It checks JSON syntax and selected fields on common types. It reports how many typed declarations received field checks. It is not a full schema.org validator, so for edge cases also run the Schema.org validator. Use this tool for a fast read on what a page declares and what is missing.",
  },
  {
    q: "What does the schema checker look at?",
    a: "It fetches the page, reads every JSON-LD block, tells you whether each one parses, lists types on top-level and @graph declarations and flags missing fields from this tool's checklists for common types like Organization, WebSite, Article, FAQPage, Product and SoftwareApplication. Nested entities are not generally inspected, apart from specific FAQPage question and answer checks.",
  },
  {
    q: "Is this the same as Google's Rich Results Test?",
    a: "No. Google's tools check eligibility for Google rich results. This checker tests JSON syntax and selected field presence. It does not verify property value types, expand contexts, compare markup with visible content or measure AI inclusion. It does not test eligibility for any search feature.",
  },
  {
    q: "Does it read microdata or RDFa?",
    a: "No, only JSON-LD, which is the format Google recommends and the one most sites use. If your markup is in microdata or RDFa, the checker will report that no JSON-LD blocks were found; other structured data may still exist.",
  },
  {
    q: "Why does it say my markup is missing properties?",
    a: "The tool applies a small field checklist for supported types. Missing checked fields and optional suggestions are review prompts, not universal schema.org requirements. Search features have their own rules; compare the actual page and use the appropriate validator.",
  },
  {
    q: "How do I find the JSON-LD declaration behind a finding?",
    a: "Each finding shows its JSON-LD block number in fetched HTML, starting at 1, and a JSON Pointer within that block. The empty pointer means the root object. For a single object under @graph, look at /@graph. For an array, /@graph/0 points to the first item and /@graph/1 to the second. Match that location in your page source or template before editing. Blocks count JSON-LD scripts, not all script tags. Older responses may have no location, and paths beyond the 512-character display budget are marked unavailable. Locations identify inspected declarations; they do not expand contexts or verify every nested entity.",
  },
  {
    q: "Is the checker free?",
    a: "Yes. URL checks allow up to 30 pages per month without an account. Pasted-code checks run locally and do not consume a URL check.",
  },
];

const schema = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "AEOCheck Schema Markup Checker",
    url: `${SITE_URL}/tools/schema-checker`,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    description: "Check a page URL or paste JSON-LD locally for syntax, detected types and selected-field checks; edit, retest and download JSON.",
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
];

export default function SchemaCheckerPage() {
  return (
    <main className="min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <SiteHeader />
      <section className="launch-section llms-tool-section">
        <div className="launch-container">
          <div className="section-intro llms-tool-intro">
            <p className="launch-eyebrow">Free tool</p>
            <h1>Free Schema Markup Checker for JSON-LD</h1>
            <p>
              Check a page URL or paste unpublished JSON-LD to inspect syntax, detected types and selected fields. See which declarations
              received field checks and which types still need a broader validator.
            </p>
          </div>
          <p className="text-center mb-6"><a href="#schema-repair-examples" className="underline">Try the broken and repaired JSON-LD examples</a></p>
          <SchemaChecker />
          <div className="llms-tool-faq">
            <h2>Schema checker questions</h2>
            {faqs.map((f) => (
              <div key={f.q} className="llms-tool-faq-item">
                <h3>{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}
            <p>
              Choose a starting point in the <Link href="/tools#schema-toolkit">Schema Toolkit</Link>. Need help interpreting results? Follow the{" "}
              <Link href="/blog/how-to-check-schema-markup">step-by-step schema markup checking guide</Link>, build FAQ markup with the{" "}
              <Link href="/tools/faq-schema-generator">FAQ schema generator</Link>, or learn about the{" "}
              <Link href="/blog/technical-aeo-guide">technical AEO fundamentals</Link>.
            </p>
          </div>
        </div>
      </section>
      <section className="launch-section"><div className="launch-container"><ServiceCta /></div></section>
      <SiteFooter />
    </main>
  );
}
