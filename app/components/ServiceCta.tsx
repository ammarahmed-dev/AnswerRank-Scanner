import ServiceCtaLink from "./ServiceCtaLink";

export default function ServiceCta({ placement = "content", faqReview = false }: { faqReview?: boolean; placement?: "content" | "report" | "home" | "pricing" }) {
  return (
    <aside className={`service-cta surface${placement === "report" ? " print-hidden" : ""}`} aria-label="Implementation help">
      <div className="service-cta-text">
        <h2>{placement === "report" ? "Want help implementing these fixes?" : "Get help applying this to your website"}</h2>
        <p>{placement === "report" && faqReview
          ? "If a confirmed FAQ issue repeats across pages, ask about a Fixes Sprint for the shared template. Agree on the affected pages and how to retest them first."
          : "Explore hands-on AEO, GEO and SEO implementation with an agreed scope and verification."} Services are separate from scanner plans.</p>
      </div>
      <ServiceCtaLink placement={placement} />
    </aside>
  );
}
