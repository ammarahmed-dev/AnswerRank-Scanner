"use client";

import { prepareRequest } from "@/lib/proposal-request";
import Link from "next/link";
import { SERVICES_PATH } from "@/lib/service-enquiry";
import { emitFunnelEvent } from "@/lib/funnel-events";

export default function ServiceCtaLink({ placement, selected = [] }: { selected?: string[]; placement: "content" | "report" | "home" | "pricing" }) {
  const review = placement === "report" && selected.length > 0;
  return <Link href={`${SERVICES_PATH}?source=${placement}${review ? "#enquiry" : ""}`}
    onNavigate={() => prepareRequest(review ? selected : [])} className="btn btn-primary service-cta-btn"
    onClick={() => emitFunnelEvent("service_cta_click", { source: placement })}>{review ? "Review request" : "Explore implementation"}</Link>;
}
