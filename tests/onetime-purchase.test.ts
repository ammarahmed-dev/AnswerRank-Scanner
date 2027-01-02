import { createHmac } from "node:crypto";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const SECRET = "test-webhook-secret";
const USER = "00000000-0000-0000-0000-000000000001";
const OTHER = "00000000-0000-0000-0000-000000000002";
const REPORT = "11111111-1111-4111-8111-111111111111";

let POST: (req: Request) => Promise<Response>;
let profile: Record<string, unknown>;
let report: { id: string; user_id: string | null; url: string; result: Record<string, unknown> } | null;
let ledger: Set<string>;
let reportStatus: number;

beforeAll(async () => {
  process.env.SUPABASE_URL = "https://db.test";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service-key";
  process.env.LEMONSQUEEZY_WEBHOOK_SECRET = SECRET;
  process.env.LEMONSQUEEZY_VARIANT_ONETIME = "100";
  ({ POST } = await import("@/app/api/webhooks/lemonsqueezy/route"));
});

beforeEach(() => {
  profile = { plan: "onetime", plan_expires_at: null, lemonsqueezy_subscription_id: null, onetime_url: "https://old.test/", onetime_scan_count: 4 };
  report = { id: REPORT, user_id: null, url: "https://bought.test/", result: { url: "https://bought.test/", score: 50, isFullReport: false } };
  ledger = new Set();
  reportStatus = 200;
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.stubGlobal("fetch", async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (url.pathname.endsWith("/rpc/apply_billing_event")) {
      if (ledger.has(body.p_event_id)) return Response.json(false);
      ledger.add(body.p_event_id);
      profile = { ...profile, ...body.p_patch };
      return Response.json(true);
    }
    if (url.pathname.endsWith("/webhook_events")) {
      const id = url.searchParams.get("event_id")!.slice(3);
      return Response.json(ledger.has(id) ? [{ event_id: id }] : []);
    }
    if (url.pathname.endsWith("/reports")) {
      if (reportStatus !== 200) return new Response("down", { status: reportStatus });
      if (method === "PATCH") {
        report = { ...report!, ...body };
        return Response.json([{ id: REPORT }]);
      }
      return Response.json(report ? [report] : []);
    }
    if (method === "PATCH") {
      profile = { ...profile, ...body };
      return Response.json([{ id: USER }]);
    }
    return Response.json([{ plan: profile.plan, plan_expires_at: profile.plan_expires_at, lemonsqueezy_subscription_id: profile.lemonsqueezy_subscription_id }]);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function order(reportId?: string) {
  const body = JSON.stringify({
    meta: { event_name: "order_created", custom_data: { user_id: USER, ...(reportId ? { report_id: reportId } : {}) } },
    data: { id: "o1", attributes: { status: "paid", first_order_item: { variant_id: 100 } } },
  });
  const signature = createHmac("sha256", SECRET).update(body).digest("hex");
  return POST(new Request("https://www.aeocheck.co/api/webhooks/lemonsqueezy", { method: "POST", body, headers: { "x-signature": signature } }));
}

describe("one-time purchase", () => {
  it("gives a repeat buyer a fresh set of scans", async () => {
    expect((await order()).status).toBe(200);
    expect(profile).toMatchObject({ plan: "onetime", onetime_url: null, onetime_scan_count: 0 });
  });

  it("unlocks the report it was bought from and locks the scans to that URL", async () => {
    expect((await order(REPORT)).status).toBe(200);
    expect(report).toMatchObject({ user_id: USER, result: { unlocked: true, isFullReport: true, score: 50 } });
    expect(profile).toMatchObject({ onetime_url: "https://bought.test/", onetime_scan_count: 1 });
  });

  it("never unlocks a report owned by someone else", async () => {
    report!.user_id = OTHER;
    expect((await order(REPORT)).status).toBe(200);
    expect(report).toMatchObject({ user_id: OTHER, result: { isFullReport: false } });
    expect(profile).toMatchObject({ plan: "onetime", onetime_url: null, onetime_scan_count: 0 });
  });

  it("does not hand out new scans when the same order is delivered twice", async () => {
    await order();
    profile = { ...profile, onetime_url: "https://used.test/", onetime_scan_count: 2 };
    expect((await order()).status).toBe(200);
    expect(profile).toMatchObject({ onetime_url: "https://used.test/", onetime_scan_count: 2 });
  });

  it("asks for a retry, granting nothing, when the report cannot be read", async () => {
    reportStatus = 503;
    profile = { ...profile, plan: "free" };
    expect((await order(REPORT)).status).toBe(500);
    expect(profile.plan).toBe("free");
    expect(ledger.size).toBe(0);
  });
});
