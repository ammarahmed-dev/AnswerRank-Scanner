import { checkJsonLdBlocks, type SchemaCheckResult } from "@/lib/schema-check-core";

export const SCHEMA_PASTE_MAX_LENGTH = 100_000;
export const SCHEMA_PASTE_MAX_DEPTH = 64;
export const SCHEMA_PASTE_MAX_NODES = 2_000;

/** Local JSON only: never create HTML, execute code, expand contexts or fetch linked values. */
export function checkPastedSchema(source: string): SchemaCheckResult {
  if (source.length > SCHEMA_PASTE_MAX_LENGTH) throw new Error("Keep pasted JSON-LD to 100,000 characters or fewer.");
  if (!source.trim()) throw new Error("Paste a JSON-LD object or array first.");
  if (source.trimStart().startsWith("<")) throw new Error("Paste JSON only, without HTML or script tags. Copy the JSON inside the JSON-LD script.");
  let parsed: unknown;
  try { parsed = JSON.parse(source); }
  catch { return checkJsonLdBlocks([source]); }
  if (typeof parsed !== "object" || parsed === null) throw new Error("JSON-LD input must be an object or array.");
  const pending: Array<{ value: unknown; depth: number }> = [{ value: parsed, depth: 0 }];
  let nodes = 0;
  while (pending.length) {
    const { value, depth } = pending.pop()!;
    if (++nodes > SCHEMA_PASTE_MAX_NODES) throw new Error("This example is too large to inspect locally. Use at most 2,000 JSON values.");
    if (depth > SCHEMA_PASTE_MAX_DEPTH) throw new Error("This example is too deeply nested. Use at most 64 nesting levels.");
    if (value && typeof value === "object") {
      for (const child of Object.values(value)) pending.push({ value: child, depth: depth + 1 });
    }
  }
  return checkJsonLdBlocks([source]);
}
