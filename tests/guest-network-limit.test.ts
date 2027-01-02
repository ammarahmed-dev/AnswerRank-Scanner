import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

let limits: typeof import("@/lib/usage-limits");
const counts = new Map<string, number>();

beforeAll(async () => {
  process.env.SUPABASE_URL = "https://db.test";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service-key";
  limits = await import("@/lib/usage-limits");
});
afterEach(() => { counts.clear(); vi.unstubAllGlobals(); });

function database() {
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    const count = counts.get(body.p_client_key) ?? 0;
    if (url.endsWith("/rpc/release_scan_usage")) {
      counts.set(body.p_client_key, Math.max(0, count - 1));
      return new Response(null, { status: 204 });
    }
    if (count >= body.p_limit) return Response.json(-1);
    counts.set(body.p_client_key, count + 1);
    return Response.json(count + 1);
  });
}

const visitor = (agent: string, ip = "203.0.113.7") =>
  limits.getClientKey(undefined, new Request("https://aeocheck.co", { headers: { "x-forwarded-for": ip, "user-agent": agent } }));

describe("guest allowance", () => {
  it("cannot be refilled indefinitely by changing the user agent", async () => {
    database();
    const allowed: boolean[] = [];
    for (let i = 0; i < 8; i++) allowed.push((await limits.reserveUsage(visitor(`agent-${i}`), 1)).allowed);
    expect(allowed).toEqual([true, true, true, true, true, false, false, false]);
    expect((await limits.reserveUsage(visitor("agent-9", "198.51.100.2"), 1)).allowed).toBe(true);
  });

  it("still gives each visitor on a shared connection their own limit", async () => {
    database();
    expect((await limits.reserveUsage(visitor("a"), 1)).allowed).toBe(true);
    expect((await limits.reserveUsage(visitor("a"), 1)).allowed).toBe(false);
    expect((await limits.reserveUsage(visitor("b"), 1)).allowed).toBe(true);
  });

  it("gives back both counts when the work fails, including behind a tool prefix", async () => {
    database();
    const key = `tool:meta:${visitor("a")}`;
    const reservation = await limits.reserveUsage(key, 3);
    expect([...counts.values()]).toEqual([1, 1]);
    await limits.releaseUsage(key, reservation);
    expect([...counts.values()]).toEqual([0, 0]);
    expect([...counts.keys()].every((k) => k.startsWith("tool:meta:"))).toBe(true);
  });

  it("does not spend the network allowance on a visitor who is already out", async () => {
    database();
    for (let i = 0; i < 6; i++) await limits.reserveUsage(visitor("a"), 1);
    expect((await limits.reserveUsage(visitor("b"), 1)).allowed).toBe(true);
  });

  it("leaves signed-in keys with a single count", async () => {
    database();
    await limits.reserveUsage("user:abc", 3);
    expect([...counts.keys()]).toEqual(["user:abc"]);
  });
});
