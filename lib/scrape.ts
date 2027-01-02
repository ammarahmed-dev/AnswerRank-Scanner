import * as cheerio from "cheerio";
import { ExtractedData } from "@/types/report";
import { ScrapedData } from "@/types/index";
import { safeFetch } from "@/lib/url-safety";
import { readBoundedText } from "@/lib/bounded-body";

function normalizeSchemaTypeLabel(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const clean = trimmed.replace(/^https?:\/\/schema\.org\//i, "");
  const splitOnHash = clean.split("#").pop() || clean;
  const splitOnSlash = splitOnHash.split("/").pop() || splitOnHash;
  return splitOnSlash.trim();
}

type JsonLdNode = Record<string, unknown>;

/** Every top-level JSON-LD node, including those in arrays and @graph containers. */
function jsonLdNodes($: cheerio.CheerioAPI): JsonLdNode[] {
  const nodes: JsonLdNode[] = [];
  const visit = (value: unknown, depth: number) => {
    if (depth > 4 || !value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      for (const item of value) visit(item, depth + 1);
      return;
    }
    const node = value as JsonLdNode;
    nodes.push(node);
    visit(node["@graph"], depth + 1);
  };
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      visit(JSON.parse($(el).html() || ""), 0);
    } catch {
      // ignore malformed JSON-LD
    }
  });
  return nodes;
}

/**
 * Removes each `<tag ...>...</tag>` span in one pass over the HTML. A pattern match here is
 * quadratic on pages with many unclosed tags.
 */
function stripElements(html: string, tag: string): string {
  const open = new RegExp(`<${tag}\\b`, "gi");
  const close = new RegExp(`</${tag}>`, "gi");
  let kept = "";
  let from = 0;
  for (let start = open.exec(html); start; start = open.exec(html)) {
    close.lastIndex = open.lastIndex;
    if (!close.exec(html)) break;
    kept += html.slice(from, start.index);
    from = open.lastIndex = close.lastIndex;
  }
  return kept + html.slice(from);
}

function extractSchemaTypesFromDom($: cheerio.CheerioAPI): string[] {
  const schemaTypes: string[] = [];

  // JSON-LD
  for (const node of jsonLdNodes($)) {
    const type = node["@type"];
    if (!type) continue;
    for (const value of Array.isArray(type) ? type : [type]) {
      const normalized = normalizeSchemaTypeLabel(String(value));
      if (normalized) schemaTypes.push(normalized);
    }
  }

  // Microdata itemtype
  $("[itemtype]").each((_, el) => {
    const itemtype = ($(el).attr("itemtype") || "").trim();
    if (!itemtype) return;
    itemtype.split(/\s+/).forEach((raw) => {
      const normalized = normalizeSchemaTypeLabel(raw);
      if (normalized) schemaTypes.push(normalized);
    });
  });

  // RDFa typeof
  $("[typeof]").each((_, el) => {
    const typeOf = ($(el).attr("typeof") || "").trim();
    if (!typeOf) return;
    typeOf.split(/\s+/).forEach((raw) => {
      const normalized = normalizeSchemaTypeLabel(raw);
      if (normalized) schemaTypes.push(normalized);
    });
  });

  return Array.from(new Set(schemaTypes));
}

export function normalizeUrl(input: string): string {
  const trimmed = input.trim().replace(/\s+/g, "");
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(withProtocol);
  parsed.hash = "";
  return parsed.toString();
}

function isPublicHttpUrl(parsed: URL): boolean {
  const validProtocol = parsed.protocol === "http:" || parsed.protocol === "https:";
  const host = parsed.hostname.toLowerCase();
  const blockedHosts = ["localhost", "127.0.0.1", "0.0.0.0", "::1"];
  const isPrivateIp =
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^169\.254\./.test(host);
  return validProtocol && Boolean(parsed.hostname) && !blockedHosts.includes(host) && !isPrivateIp;
}

export function validateUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return isPublicHttpUrl(parsed);
  } catch {
    return false;
  }
}

export async function fetchHtml(url: string): Promise<string> {
  return (await fetchHtmlPage(url)).html;
}

export async function fetchHtmlPage(url: string, signal?: AbortSignal): Promise<{ html: string; finalUrl: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const { response: res, finalUrl } = await safeFetch(url, {
      signal: signal ? AbortSignal.any([signal, controller.signal]) : controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; AEOCheckScanner/1.0; +https://www.aeocheck.co)",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
      },
    });

    if (!validateUrl(finalUrl)) {
      throw new Error("Invalid URL. Only public http(s) URLs are supported.");
    }

    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      if (res.status === 403 || res.status === 401) throw new Error("Blocked by target website");
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html") && !contentType.includes("text/plain")) {
      await res.body?.cancel().catch(() => undefined);
      throw new Error("URL does not return an HTML page.");
    }

    const text = await readBoundedText(res, 2_500_000);
    if (!text.trim()) throw new Error("Empty HTML response");
    return { html: text, finalUrl };
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchJinaReaderText(url: string, signal?: AbortSignal): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const readerUrl = `https://r.jina.ai/${url}`;
  // Default markdown output. ("X-Respond-With: no-content" made the reader reject every request.)
  const headers: Record<string, string> = {
    Accept: "text/plain",
  };

  if (process.env.JINA_API_KEY) {
    headers.Authorization = `Bearer ${process.env.JINA_API_KEY}`;
  }

  try {
    const res = await fetch(readerUrl, {
      signal: signal ? AbortSignal.any([signal, controller.signal]) : controller.signal,
      redirect: "follow",
      headers,
    });

    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      throw new Error(`scrape:jina:http:${res.status}`);
    }

    const text = await readBoundedText(res, 200_000);
    if (!text.trim()) throw new Error("scrape:jina:empty");
    return text.slice(0, 50000);
  } finally {
    clearTimeout(timeout);
  }
}

export function parseReaderTextToScrapedData(
  readerText: string,
  baseUrl: string
): ScrapedData {
  const lines = readerText.split(/\r?\n/).map((line) => line.trim());
  const titleLine = lines.find((line) => line.toLowerCase().startsWith("title:"));
  const title = titleLine?.replace(/^title:\s*/i, "").trim() || new URL(baseUrl).hostname;
  const markdownIndex = lines.findIndex((line) => line.toLowerCase().includes("markdown content"));
  const contentLines = markdownIndex >= 0 ? lines.slice(markdownIndex + 1) : lines;
  const headings = contentLines
    .filter((line) => /^#{1,3}\s+/.test(line))
    .slice(0, 60)
    .map((line) => {
      const level = line.match(/^#+/)?.[0].length ?? 2;
      const text = line.replace(/^#{1,6}\s+/, "").trim();
      return `H${Math.min(level, 3)}: ${text}`;
    });
  const bodyText = contentLines
    .join(" ")
    .replace(/^#+\s+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 8000);
  const wordCount = bodyText.split(/\s+/).filter(Boolean).length;

  return {
    url: baseUrl,
    title,
    metaDescription: "",
    canonical: "",
    headings,
    schemaTypes: [],
    schemaBlocks: 0,
    bodyText,
    images: [],
    internalLinks: 0,
    wordCount,
    ogTitle: "",
    ogDescription: "",
    ogImage: "",
    readabilityScore: bodyText ? calculateFleschScore(bodyText) : undefined,
    source: "reader",
  };
}

export function parseHtml(html: string, baseUrl: string): ExtractedData {
  const $ = cheerio.load(html);
  const parsedBase = new URL(baseUrl);

  // Basic metadata
  const pageTitle = $("title").first().text().trim();
  const metaDescription =
    $('meta[name="description" i]').attr("content")?.trim() ?? "";
  const canonicalUrl =
    $('link[rel="canonical"]').attr("href")?.trim() ?? "";

  // Open Graph
  const ogTitle =
    $('meta[property="og:title" i], meta[name="og:title" i]').attr("content")?.trim() ?? "";
  const ogDescription =
    $('meta[property="og:description" i], meta[name="og:description" i]').attr("content")?.trim() ?? "";

  // Twitter
  const twitterTitle =
    $('meta[name="twitter:title" i]').attr("content")?.trim() ?? "";
  const twitterDescription =
    $('meta[name="twitter:description" i]').attr("content")?.trim() ?? "";

  // Headings
  const h1Tags: string[] = [];
  $("h1").each((_, el) => {
    const text = $(el).text().trim();
    if (text) h1Tags.push(text);
  });

  const h2Tags: string[] = [];
  $("h2").each((_, el) => {
    const text = $(el).text().trim();
    if (text) h2Tags.push(text);
  });

  // JSON-LD schemas
  const jsonLdBlocks: object[] = [];
  const schemaTypes: string[] = extractSchemaTypesFromDom($);
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const parsed = JSON.parse($(el).html() || "");
      jsonLdBlocks.push(parsed);
    } catch {
      // ignore malformed JSON-LD
    }
  });

  // Images
  const images = $("img");
  const imageCount = images.length;
  let imagesMissingAlt = 0;
  images.each((_, el) => {
    const alt = $(el).attr("alt");
    if (!alt || alt.trim() === "") imagesMissingAlt++;
  });

  // Links
  let internalLinks = 0;
  let externalLinks = 0;
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") || "";
    try {
      const resolved = new URL(href, baseUrl);
      if (resolved.hostname === parsedBase.hostname) {
        internalLinks++;
      } else {
        externalLinks++;
      }
    } catch {
      // relative link
      internalLinks++;
    }
  });

  // Body text
  $("script, style, noscript, nav, footer, header").remove();
  const rawText = $("body").text().replace(/\s+/g, " ").trim();
  const bodyText = rawText.slice(0, 8000);

  return {
    pageTitle,
    metaDescription,
    h1Tags,
    h2Tags,
    canonicalUrl,
    ogTitle,
    ogDescription,
    twitterTitle,
    twitterDescription,
    jsonLdBlocks,
    schemaTypes,
    imageCount,
    imagesMissingAlt,
    internalLinks,
    externalLinks,
    bodyText,
  };
}

// Cheerio's .text() joins adjacent elements without separators, so minified HTML turns
// "<h2>Title</h2><p>Text</p>" into "TitleText". Add a space after closing block/inline-block tags.
const TEXT_BREAKS = /<\/(?:p|div|section|article|main|aside|li|ul|ol|h[1-6]|tr|td|th|dd|dt|dl|blockquote|figcaption|pre|button|a|label|span|table|form|details|summary)>|<br\s*\/?>/gi;

function spaceTextBreaks(html: string): string {
  return html.replace(TEXT_BREAKS, "$& ");
}

const BLOCK_DESCENDANTS = "p, li, div, ul, ol, blockquote, table, section, article, h1, h2, h3, h4, h5, h6";

/**
 * Readable prose for the readability score: leaf paragraphs/list items/text blocks with at least
 * five words, each ended with a full stop. Navigation labels, buttons and headings are skipped so
 * they do not merge into one endless "sentence".
 */
function extractProse($: cheerio.CheerioAPI): string {
  const units: string[] = [];
  $("p, li, blockquote, dd, div, td").each((_, el) => {
    const node = $(el);
    if (node.find(BLOCK_DESCENDANTS).length > 0) return;
    const text = node.text().replace(/\s+/g, " ").trim();
    if (text.split(" ").length < 5) return;
    units.push(/[.!?]$/.test(text) ? text : `${text}.`);
  });
  return units.join(" ").slice(0, 8000);
}

function calculateFleschScore(text: string): number {
  // Clean text - remove special chars, extra spaces
  const cleaned = text
    .replace(/[^a-zA-Z\s.!?]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return 0;

  // Count sentences
  const sentences = cleaned
    .split(/[.!?]+/)
    .filter((s) => s.trim().length > 3);
  const sentenceCount = Math.max(sentences.length, 1);

  // Count words
  const words = cleaned.split(/\s+/).filter((w) => w.length > 0);
  const wordCount = Math.max(words.length, 1);

  // Count syllables
  function countSyllables(word: string): number {
    word = word.toLowerCase().replace(/[^a-z]/g, "");
    if (word.length <= 3) return 1;
    word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "");
    word = word.replace(/^y/, "");
    const matches = word.match(/[aeiouy]{1,2}/g);
    return matches ? matches.length : 1;
  }

  const syllableCount = words.reduce(
    (sum, word) => sum + countSyllables(word), 0
  );

  // Flesch Reading Ease formula
  const score = 206.835
    - 1.015 * (wordCount / sentenceCount)
    - 84.6 * (syllableCount / wordCount);

  // Clamp between 0-100
  return Math.round(Math.min(100, Math.max(0, score)));
}

export function parseHtmlToScrapedData(
  html: string,
  baseUrl: string
): ScrapedData {
  const $ = cheerio.load(html);
  const parsedBase = new URL(baseUrl);

  // Basic metadata
  const title = $("title").first().text().trim();
  const metaDescription =
    $('meta[name="description" i]').attr("content")?.trim() ?? "";
  const ogTitle =
    $('meta[property="og:title" i], meta[name="og:title" i]').attr("content")?.trim() ?? "";
  const ogDescription =
    $('meta[property="og:description" i], meta[name="og:description" i]').attr("content")?.trim() ?? "";
  const ogImage =
    $('meta[property="og:image" i], meta[name="og:image" i]').attr("content")?.trim() ?? "";
  const canonical =
    $('link[rel="canonical"]').attr("href")?.trim() ?? "";

  // Collect all headings with type prefix
  const headings: string[] = [];

  $("h1").each((_, el) => {
    const text = $(el).text().trim();
    if (text) headings.push(`H1: ${text}`);
  });

  $("h2").each((_, el) => {
    const text = $(el).text().trim();
    if (text) headings.push(`H2: ${text}`);
  });

  $("h3").each((_, el) => {
    const text = $(el).text().trim();
    if (text) headings.push(`H3: ${text}`);
  });

  // JSON-LD schemas
  let schemaBlocks = 0;
  const schemaTypes: string[] = extractSchemaTypesFromDom($);
  $('script[type="application/ld+json"]').each(() => {
    schemaBlocks++;
  });

  // Images with alt text tracking
  const images: { hasAlt: boolean }[] = [];
  $("img").each((_, el) => {
    const node = $(el);
    // alt="" is the correct way to mark a decorative image, so only a missing alt attribute counts
    // as a problem (images hidden from assistive tech are decorative too).
    const decorative = ["presentation", "none"].includes((node.attr("role") ?? "").toLowerCase()) || node.attr("aria-hidden") === "true";
    images.push({
      hasAlt: node.attr("alt") !== undefined || decorative,
    });
  });

  // Links
  let internalLinks = 0;
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") || "";
    try {
      const resolved = new URL(href, baseUrl);
      if (resolved.hostname === parsedBase.hostname) {
        internalLinks++;
      }
    } catch {
      // relative link counts as internal
      internalLinks++;
    }
  });

  // Body text - strip nav/footer/header/script/style first
  const bodyHtml = html; // Keep original for extraction
  const cleanHtml = ["script", "style", "nav", "footer", "header"].reduce(stripElements, spaceTextBreaks(bodyHtml));

  const $clean = cheerio.load(cleanHtml);
  const rawText = $clean("body").text().replace(/\s+/g, " ").trim();
  const bodyText = rawText.slice(0, 8000);

  // Word count
  const wordCount = bodyText
    .split(/\s+/)
    .filter((word) => word.length > 0).length;

  // E-E-A-T signals

  // 1. Author detection
  const authorSelectors = [
    '[rel="author"]',
    '[class*="author"]',
    '[class*="byline"]',
    '[itemprop="author"]',
    "[data-author]",
    ".post-author",
    ".article-author",
  ];
  let hasAuthor = false;
  for (const selector of authorSelectors) {
    if ($(selector).length > 0) {
      hasAuthor = true;
      break;
    }
  }
  // Also check schema for author
  const hasPersonSchema = schemaTypes.some((t) =>
    ["Person", "author"].includes(t)
  );
  if (hasPersonSchema || jsonLdNodes($).some((node) => Boolean(node.author))) hasAuthor = true;

  // 2. About/Contact page detection from links
  let hasAboutPage = false;
  let hasContactPage = false;
  $("a[href]").each((_, el) => {
    const href = ($(el).attr("href") || "").toLowerCase();
    const text = ($(el).text() || "").toLowerCase().trim();
    if (
      href.includes("/about") ||
      text === "about" ||
      text === "about us" ||
      text === "our team" ||
      text === "who we are"
    ) hasAboutPage = true;
    if (
      href.includes("/contact") ||
      text === "contact" ||
      text === "contact us" ||
      text === "get in touch"
    ) hasContactPage = true;
  });

  // 3. Date signals
  let datePublished = "";
  let dateModified = "";

  // Check meta tags
  datePublished = $('meta[property="article:published_time"]').attr("content")?.trim()
    || $('meta[name="date" i]').attr("content")?.trim()
    || $('meta[name="publish-date" i]').attr("content")?.trim()
    || "";

  dateModified = $('meta[property="article:modified_time"]').attr("content")?.trim()
    || $('meta[name="last-modified" i]').attr("content")?.trim()
    || "";

  // Check schema for dates
  for (const node of jsonLdNodes($)) {
    if (!datePublished && typeof node.datePublished === "string") datePublished = node.datePublished;
    if (!dateModified && typeof node.dateModified === "string") dateModified = node.dateModified;
  }

  // Check time elements
  if (!datePublished) {
    const timeEl = $("time[datetime]").first();
    if (timeEl.length) datePublished = timeEl.attr("datetime") || "";
  }

  // Readability score
  const prose = extractProse($clean);
  const readabilityScore = prose.split(/\s+/).filter(Boolean).length >= 30 ? calculateFleschScore(prose) : undefined;

  return {
    url: baseUrl,
    title,
    metaDescription,
    canonical,
    headings,
    schemaTypes,
    schemaBlocks,
    bodyText,
    images,
    internalLinks,
    wordCount,
    ogTitle,
    ogDescription,
    ogImage,
    hasAuthor,
    hasAboutPage,
    hasContactPage,
    datePublished,
    dateModified,
    hasPersonSchema,
    readabilityScore,
  };
}


