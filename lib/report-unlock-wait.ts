const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 3000));

/**
 * The payment notification that unlocks a report can arrive a few seconds after the buyer is
 * sent back to it, so reload until the server stops returning the preview.
 */
export async function loadUntilUnlocked<T extends { redacted?: boolean }>(
  load: () => Promise<T>,
  { attempts = 10, wait = pause }: { attempts?: number; wait?: () => Promise<void> } = {}
): Promise<T> {
  let report = await load();
  for (let attempt = 1; attempt < attempts && report.redacted; attempt++) {
    await wait();
    report = await load();
  }
  return report;
}
