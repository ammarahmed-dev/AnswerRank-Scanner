import { describe, expect, it, vi } from "vitest";
import { loadUntilUnlocked } from "@/lib/report-unlock-wait";

const wait = vi.fn(async () => {});

describe("waiting for a purchase to unlock a report", () => {
  it("keeps asking until the full report arrives", async () => {
    const load = vi.fn().mockResolvedValueOnce({ redacted: true }).mockResolvedValueOnce({ redacted: true }).mockResolvedValue({ redacted: false });
    expect(await loadUntilUnlocked(load, { attempts: 5, wait })).toEqual({ redacted: false });
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("gives up with the preview rather than waiting forever", async () => {
    const load = vi.fn(async () => ({ redacted: true }));
    expect(await loadUntilUnlocked(load, { attempts: 4, wait })).toEqual({ redacted: true });
    expect(load).toHaveBeenCalledTimes(4);
  });
});
