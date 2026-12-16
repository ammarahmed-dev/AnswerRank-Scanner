// A one-use draft for client-side navigation. Never put a checked address in
// routing parameters, browser storage, analytics or the clipboard.
let draft: string | undefined;
let expiry: ReturnType<typeof setTimeout> | undefined;

export function canOfferScannerDraft(address: string) {
  try {
    const parsed = new URL(address);
    return /^https?:$/.test(parsed.protocol) && !parsed.username && !parsed.password &&
      !address.includes("?") && !address.includes("#");
  } catch {
    return false;
  }
}

export function prepareScannerDraft(address: string) {
  clearTimeout(expiry);
  draft = undefined;
  if (!canOfferScannerDraft(address)) return;
  draft = address;
  expiry = setTimeout(() => { draft = undefined; }, 15000);
}

export function takeScannerDraft(destination: string) {
  const address = draft;
  clearTimeout(expiry);
  draft = undefined;
  return destination === "/#scanner" ? address : undefined;
}
