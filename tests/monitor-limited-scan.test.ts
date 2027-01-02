import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

const { sent, scan } = vi.hoisted(() => ({
  sent: [] as Array<{ subject: string; html: string }>,
  scan: { source: "html" as "html" | "reader", score: 95 },
}));

vi.mock("resend", () => ({
  Resend: class { emails = { send: async (message: { subject: string; html: string }) => { sent.push(message); return { error: null }; } }; },
}));
vi.mock("@/lib/scan-core", () => ({
  runScanCore: async () => ({
    score: scan.score,
    categoryScores: { schema: scan.score },
    methodology: { version: "v1", evidence: { pageSource: scan.source } },
  }),
}));

let GET: (req: Request) => Promise<Response>;

beforeAll(async () => {
  process.env.SUPABASE_URL = "https://db.test";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service-key";
  process.env.CRON_SECRET = "cron-secret";
  process.env.RESEND_API_KEY = "synthetic";
  ({ GET } = await import("@/app/api/cron/monitor-emails/route"));
});

afterEach(() => { sent.length = 0; vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const snap = (score: number, methodology_version: string) => ({ score, category_scores: { schema: score }, scanned_at: "2026-12-01T00:00:00Z", methodology_version });

async function run(history: Array<ReturnType<typeof snap>>) {
  const saved: string[] = [];
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (url.includes("/monitored_urls?")) {
      return Response.json(url.includes("frequency=eq.weekly") ? [{ id: "m1", url: "https://example.com/", label: null, user_id: "u1", frequency: "weekly", last_scanned_at: null }] : []);
    }
    if (url.includes("/rpc/save_monitor_snapshot")) {
      const body = JSON.parse(String(init?.body));
      saved.push(body.p_methodology_version);
      return Response.json([{ id: "s", score: body.p_score, scanned_at: "2026-12-08T00:00:00Z" }]);
    }
    if (url.includes("/auth/v1/admin/users/")) return Response.json({ email: "synthetic@example.invalid" });
    return Response.json(history);
  });
  await GET(new Request("https://www.aeocheck.co/api/cron/monitor-emails", { headers: { authorization: "Bearer cron-secret" } }));
  return saved;
}

describe("scans that could only read the fallback text", () => {
  it("are recorded separately and never raise a drop alert", async () => {
    Object.assign(scan, { source: "reader", score: 73 });
    const saved = await run([snap(95, "v1")]);
    expect(saved).toEqual(["v1+limited"]);
    expect(sent[0].subject).not.toMatch(/dropped/);
    expect(sent[0].html).toMatch(/blocked direct access/);
  });

  it("do not hide a real drop on the next full scan", async () => {
    Object.assign(scan, { source: "html", score: 60 });
    await run([snap(73, "v1+limited"), snap(95, "v1")]);
    expect(sent[0].subject).toMatch(/dropped 35 points/);
    expect(sent[0].html).not.toMatch(/blocked direct access/);
  });
});
