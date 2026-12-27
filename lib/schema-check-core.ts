/**
 * JSON-LD inspection for the free schema checker: parses every ld+json block, lists the entity
 * types, and applies a small field-presence checklist where one is available. These are tool
 * heuristics, not universal schema.org requirements or a Google eligibility test. Microdata and
 * RDFa are not read; JSON-LD contexts are not expanded.
 */

type Json = Record<string, unknown>;

export type SchemaBlock = { index: number; valid: boolean; error?: string; types: string[] };
export type SchemaEntity = {
  type: string;
  /** Checker-derived location in a JSON-LD input block; older responses may omit it. */
  source?: { block: number; pointer?: string };
  /** Explicit coverage; absent in an older response means unassessed, not a pass. */
  rulesChecked?: boolean;
  /** Raw mainEntity slots, including malformed entries and references. */
  faqEntryCount?: number;
  missingRequired: string[];
  missingRecommended: string[];
};
export type SchemaCheckResult = {
  /** Fetched HTML only. Excluded template scripts are never parsed or numbered. */
  templateBlocks?: number;
  blocks: SchemaBlock[];
  entities: SchemaEntity[];
  types: string[];
  suggestions: string[];
};

type Spec = { required: string[]; recommended: string[] };

const SPECS: Record<string, Spec> = {
  Organization: { required: ["name", "url"], recommended: ["logo", "sameAs", "description"] },
  WebSite: { required: ["name", "url"], recommended: ["publisher"] },
  WebPage: { required: ["name"], recommended: ["description", "isPartOf"] },
  Article: { required: ["headline", "author", "datePublished"], recommended: ["dateModified", "image", "publisher"] },
  FAQPage: { required: ["mainEntity"], recommended: [] },
  Product: { required: ["name"], recommended: ["offers", "image", "description", "aggregateRating"] },
  SoftwareApplication: { required: ["name"], recommended: ["applicationCategory", "operatingSystem", "offers"] },
  LocalBusiness: { required: ["name", "address"], recommended: ["telephone", "openingHours", "url"] },
  BreadcrumbList: { required: ["itemListElement"], recommended: [] },
  Person: { required: ["name"], recommended: ["url", "sameAs", "jobTitle"] },
  HowTo: { required: ["name", "step"], recommended: ["description"] },
};

// Subtypes that follow their parent's property list.
const ALIASES: Record<string, string> = {
  BlogPosting: "Article",
  NewsArticle: "Article",
  TechArticle: "Article",
  OnlineBusiness: "Organization",
  Corporation: "Organization",
  ProfessionalService: "LocalBusiness",
  Restaurant: "LocalBusiness",
  Store: "LocalBusiness",
  WebApplication: "SoftwareApplication",
  MobileApplication: "SoftwareApplication",
};

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function typesOf(node: Json): string[] {
  const raw = node["@type"];
  const list = Array.isArray(raw) ? raw : raw === undefined ? [] : [raw];
  return list.filter((t): t is string => typeof t === "string").map((t) => t.replace(/^https?:\/\/schema\.org\//, ""));
}

function hasValue(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

/** Top-level nodes of a parsed block: handles arrays and @graph. */
function flatten(parsed: unknown): Array<{ node: Json; pointer?: string }> {
  const nodes: Array<{ node: Json; pointer?: string }> = [];
  // Source metadata must not grow quadratically on deeply nested @graph structures.
  const childPointer = (pointer: string | undefined, token: string): string | undefined => {
    if (pointer === undefined) return undefined;
    const next = `${pointer}/${token}`;
    return next.length <= 512 ? next : undefined;
  };
  const visit = (value: unknown, pointer: string | undefined) => {
    if (Array.isArray(value)) return value.forEach((item, index) => visit(item, childPointer(pointer, String(index))));
    if (!isObject(value)) return;
    // JSON-LD 1.1 also permits a single node. Preserve its actual path and
    // avoid reading a literal's datatype as an entity declaration.
    const graph = value["@graph"];
    if (Array.isArray(graph) || (isObject(graph) && !Object.hasOwn(graph, "@value"))) {
      visit(graph, childPointer(pointer, "@graph"));
    }
    if (value["@type"] !== undefined) nodes.push({ node: value, pointer });
  };
  visit(parsed, "");
  return nodes;
}

// Look for inline text only. Do not expand contexts or follow references.
function hasFaqText(value: unknown): boolean {
  const values = Array.isArray(value) ? value : [value];
  return values.some(item => {
    const text = isObject(item) ? item["@value"] : item;
    return typeof text === "string" && text.trim().length > 0;
  });
}

function faqProblems(node: Json): string[] {
  const questions = Array.isArray(node.mainEntity) ? node.mainEntity : [node.mainEntity];
  let count = 0;
  const examples: string[] = [];
  questions.forEach((question, index) => {
    const name = isObject(question) && hasFaqText(question.name);
    const answer = isObject(question) ? question.acceptedAnswer : undefined;
    const answers = Array.isArray(answer) ? answer : [answer];
    const text = answers.length > 0 && answers.every(item => isObject(item) && hasFaqText(item.text));
    if (name && text) return;
    count++;
    if (examples.length < 3) {
      const fields = name ? "answer text" : text ? "name" : "name and answer text";
      examples.push(`Question ${index + 1}: check ${fields}.`);
    }
  });
  if (!count) return [];
  const remaining = count - examples.length;
  if (remaining) examples.push(`${remaining} more ${remaining === 1 ? "question needs" : "questions need"} review.`);
  return [`${count} ${count === 1 ? "question needs" : "questions need"} review. ${examples.join(" ")}`];
}

export function checkJsonLdBlocks(rawBlocks: string[]): SchemaCheckResult {
  const blocks: SchemaBlock[] = [];
  const entities: SchemaEntity[] = [];
  // Identity entities declared inside another entity (e.g. BlogPosting.publisher) count for suggestions.
  const nestedTypes = new Set<string>();

  rawBlocks.forEach((raw, i) => {
    try {
      const nodes = flatten(JSON.parse(raw));
      const types = nodes.flatMap(({ node }) => typesOf(node));
      blocks.push({ index: i + 1, valid: true, types });
      for (const { node, pointer } of nodes) {
        const source = pointer === undefined ? { block: i + 1 } : { block: i + 1, pointer };
        for (const key of ["publisher", "author", "provider", "creator"]) {
          const values = Array.isArray(node[key]) ? (node[key] as unknown[]) : [node[key]];
          for (const v of values) if (isObject(v)) typesOf(v).forEach((t) => nestedTypes.add(t));
        }
        for (const type of typesOf(node)) {
          const checklist = Object.hasOwn(ALIASES, type) ? ALIASES[type] : type;
          const spec = Object.hasOwn(SPECS, checklist) ? SPECS[checklist] : undefined;
          if (!spec) {
            entities.push({ type, source, rulesChecked: false, missingRequired: [], missingRecommended: [] });
            continue;
          }
          const missingRequired = spec.required.filter((p) => !hasValue(node[p]));
          if (type === "FAQPage" && !missingRequired.length) missingRequired.push(...faqProblems(node));
          const entity: SchemaEntity = {
            type, source, rulesChecked: true, missingRequired,
            missingRecommended: spec.recommended.filter((p) => !hasValue(node[p])),
          };
          if (type === "FAQPage") {
            const value = node.mainEntity;
            entity.faqEntryCount = Array.isArray(value) ? value.length : value == null ? 0 : 1;
          }
          entities.push(entity);
        }
      }
    } catch (err) {
      blocks.push({ index: i + 1, valid: false, error: err instanceof SyntaxError ? err.message.slice(0, 160) : "Could not parse", types: [] });
    }
  });

  const types = [...new Set(entities.map((e) => e.type))];
  const has = (...names: string[]) => names.some((n) => types.includes(n) || nestedTypes.has(n));
  const suggestions: string[] = [];
  if (!blocks.length) suggestions.push("No JSON-LD structured data found. Add Organization and WebSite markup to the homepage and Article markup to posts.");
  if (blocks.some((b) => !b.valid)) {
    // A broken block may already contain any apparently absent declaration.
    suggestions.push("Fix the blocks that fail to parse, then retest before adding markup. Invalid JSON can hide declarations.");
    return { blocks, entities, types, suggestions };
  }
  if (blocks.length && !has("Organization", "LocalBusiness", "Person")) suggestions.push("Add Organization (or LocalBusiness / Person) markup so AI engines can identify who publishes the page.");
  if (blocks.length && !has("WebSite", "WebPage", "Article", "BlogPosting", "NewsArticle", "Product", "SoftwareApplication")) suggestions.push("Add markup that describes the page itself (WebPage, Article, Product or SoftwareApplication).");
  if (blocks.length && !has("FAQPage")) suggestions.push("If the page answers common questions, add FAQPage markup that matches the visible Q&A.");
  return { blocks, entities, types, suggestions };
}
