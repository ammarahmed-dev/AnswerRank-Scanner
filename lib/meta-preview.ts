/** Resolve an illustrative image reference, never against AEOCheck's own document.
 * This parses returned HTML evidence only; CSP/base-uri and rendered/platform selection are not reproduced.
 */
export function resolveMetaPreviewImage(image: string, fetchedUrl?: string, baseHref?: string): string | null {
  if (!image.trim()) return null;
  let base: URL | undefined;
  if (fetchedUrl) {
    try {
      const fetched = new URL(fetchedUrl);
      if (["http:", "https:"].includes(fetched.protocol)) base = fetched;
    } catch { /* Older responses can lack a usable fetched source. */ }
  }
  if (base && baseHref !== undefined) {
    try {
      const candidate = new URL(baseHref, base);
      // HTML ignores invalid, data: and javascript: base hrefs; later bases are not considered.
      if (!["data:", "javascript:"].includes(candidate.protocol)) base = candidate;
    } catch { /* Keep the fetched document as the fallback base. */ }
  }
  try {
    const resolved = new URL(image.trim(), base);
    if (!["http:", "https:"].includes(resolved.protocol) || resolved.username || resolved.password) return null;
    return resolved.href;
  } catch {
    return null;
  }
}
