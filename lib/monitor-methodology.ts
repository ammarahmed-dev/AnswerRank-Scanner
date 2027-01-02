/**
 * The method a snapshot is recorded under. A scan that could only read the fallback text scores
 * many signals neutrally, so it is comparable with other limited scans and not with full ones.
 */
export function snapshotMethodology(methodology?: { version: string; evidence?: { pageSource?: string } }): string | undefined {
  if (!methodology) return undefined;
  return methodology.evidence?.pageSource === "reader" ? `${methodology.version}+limited` : methodology.version;
}
