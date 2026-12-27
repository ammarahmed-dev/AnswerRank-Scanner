import * as cheerio from "cheerio";
import { checkJsonLdBlocks, type SchemaCheckResult } from "@/lib/schema-check-core";
export type { SchemaBlock, SchemaEntity, SchemaCheckResult } from "@/lib/schema-check-core";

/** Extract fetched HTML scripts on the server; keep the shared field checker browser-safe. */
export function checkSchema(html: string): SchemaCheckResult {
  const $ = cheerio.load(html);
  const scripts = $('script[type="application/ld+json"]').toArray();
  // Cheerio's element-only parents() stops at the template's fragment root.
  // Follow raw parent links and cache shared ancestry across sibling scripts.
  const inTemplate = new Map<object, boolean>();
  const blocks = scripts.filter(el => {
    const path: object[] = [];
    let excluded = false;
    for (let node = el.parent; node; node = node.parent) {
      const known = inTemplate.get(node);
      if (known !== undefined) {
        excluded = known;
        break;
      }
      path.push(node);
      if (node.type === "tag" && node.name === "template" && node.namespace === "http://www.w3.org/1999/xhtml") {
        excluded = true;
        break;
      }
    }
    for (const ancestor of path) inTemplate.set(ancestor, excluded);
    return !excluded;
  })
    .map((el) => $(el).contents().text().trim());
  const report = checkJsonLdBlocks(blocks);
  const templateBlocks = scripts.length - blocks.length;
  if (!templateBlocks) return report;
  // Avoid recommending additions until the user can check rendered markup.
  return { ...report, templateBlocks, suggestions: report.blocks.some(b => !b.valid) ? report.suggestions : [] };
}
