import { readdir, readFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";

// A bounded guard for common prose/serialized search-metric formats, not a general DLP scanner.
// Dates, test counts, public study measurements and qualitative decisions are not search rows.
const number = String.raw`[0-9][0-9,]*(?:\.[0-9]+)?[kKmM]?`;
const patterns = [
  new RegExp(String.raw`\b${number}\s+(?:impressions?|impr|clicks?)\b`, "i"),
  new RegExp(String.raw`\b(?:impressions?|clicks?|ctr)\b["']?\s*[:=|]\s*["']?${number}`, "i"),
  new RegExp(String.raw`\bpos\s*[:=]?\s*${number}\b`, "i"),
  new RegExp(String.raw`\bposition\s*[:=]\s*${number}\b`, "i"),
];

export function metricLineNumbers(source) {
  return source.split(/\r?\n/).flatMap((line, index) => patterns.some(pattern => pattern.test(line)) ? [index + 1] : []);
}

export async function inspectPublicDocs(root) {
  const findings = [];
  async function visit(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = join(directory, entry.name);
      if (entry.isDirectory()) await visit(file);
      else if (entry.isFile() && /\.md$/i.test(entry.name)) {
        for (const line of metricLineNumbers(await readFile(file, "utf8"))) findings.push({ file, line });
      }
    }
  }
  await visit(root);
  return findings;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    if ((await inspectPublicDocs(resolve("docs"))).length) {
      console.error("Public documentation privacy check failed. Review notes privately; matched content is omitted.");
      process.exitCode = 1;
    } else console.log("Public documentation privacy check passed.");
  } catch {
    console.error("Public documentation privacy check could not inspect documentation. Details omitted.");
    process.exitCode = 1;
  }
}
