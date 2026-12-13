import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { describe, expect, it, vi } from "vitest";
import ServicesPage from "@/app/services/aeo-geo-implementation/page";
import { SERVICE_ENGAGEMENTS } from "@/lib/service-enquiry";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("@/app/components/SiteHeader", () => ({ default: () => null }));
vi.mock("@/app/components/SiteFooter", () => ({ default: () => null }));

describe("implementation scope choice", () => {
  const $ = load(renderToStaticMarkup(createElement(ServicesPage)));
  it("names each package link and keeps navigation on the current page", () => {
    const cards = $(".services-package");
    expect(cards.length).toBe(SERVICE_ENGAGEMENTS.length - 1);
    cards.each((_, card) => {
      const label = $(card).find("h3").text();
      expect($(card).find("a").text()).toBe("Discuss " + label);
      expect($(card).find("a").attr("href")).toBe("#enquiry");
    });
  });
  it("offers an editable neutral starting choice before personal details", () => {
    expect($("#enquiry form").length).toBe(1);
    expect($("#enquiry form").find("input,select").first().attr("id")).toBe("service-engagement");
    expect($("#service-engagement").val()).toBe("unsure");
    expect($("#service-engagement option").map((_, el) => $(el).text()).get()).toEqual(SERVICE_ENGAGEMENTS.map(e => e.label));
  });
});
