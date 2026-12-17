import { SERVICES_PATH } from "./service-enquiry";

// Only reviewed topic names may leave the report view. Never interpolate scan text.
const topics = new Map([
  ["title", "Page title"], ["meta_desc", "Meta description"],
  ["h1", "Main heading"], ["heading_structure", "Heading structure"],
  ["schema_present", "Structured data"], ["faq_schema", "FAQ markup"],
  ["article_schema", "Article markup"], ["structured_density", "Structured data"],
  ["canonical", "Canonical URL"], ["og_tags", "Social previews"],
  ["og_image", "Social previews"], ["alt_text", "Image descriptions"],
  ["internal_links", "Internal links"], ["qa_structure", "Question and answer structure"],
]);

export function proposalTopics(visibleIds: string[]) {
  return [...new Set(visibleIds.flatMap(id => topics.get(id) ?? []))];
}

const allowed = new Set(topics.values());
export function requestMessage(selected: string[]) {
  const labels = [...new Set(selected.filter(name => allowed.has(name)))];
  if (!labels.length) return "";
  return "Please review these areas and confirm which changes are needed:\n" +
    labels.map(label => "- " + label).join("\n") +
    "\n\nPlease propose a scope, estimated cost and how you would verify the changes.";
}

// Client navigation only. An interrupted transition must not seed a later enquiry.
let pending = "";
let timer: ReturnType<typeof setTimeout> | undefined;
export function prepareRequest(selected: string[]) {
  clearTimeout(timer);
  pending = requestMessage(selected);
  if (pending) timer = setTimeout(() => { pending = ""; }, 15000);
}

export function takeRequest(destination: string) {
  clearTimeout(timer);
  const message = pending;
  pending = "";
  return destination === SERVICES_PATH + "?source=report#enquiry" ? message : "";
}
