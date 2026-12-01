import * as cheerio from "cheerio";
import { checkJsonLdBlocks, type SchemaCheckResult } from "@/lib/schema-check-core";
export type { SchemaBlock, SchemaEntity, SchemaCheckResult } from "@/lib/schema-check-core";

/** Extract fetched HTML scripts on the server; keep the shared field checker browser-safe. */
export function checkSchema(html: string): SchemaCheckResult {
  const $ = cheerio.load(html);
  const blocks = $('script[type="application/ld+json"]').toArray()
    .map((el) => $(el).contents().text().trim());
  return checkJsonLdBlocks(blocks);
}
