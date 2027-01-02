import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

const { delivery } = vi.hoisted(() => ({ delivery: { error: null as { message: string } | null } }));
vi.mock("resend", () => ({ Resend: class { emails = { send: async () => delivery }; } }));

let GET: (req: Request) => Promise<Response>;

beforeAll(async () => {
  process.env.SUPABASE_URL = "https://db.test";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service-key";
  process.env.CRON_SECRET = "cron-secret";
  process.env.RESEND_API_KEY = "synthetic";
  ({ GET } = await import("@/app/api/cron/followup-email/route"));
});

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

async function run() {
  const marks: boolean[] = [];
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (init?.method === "PATCH") { marks.push(JSON.parse(String(init.body)).followup_email_sent); return new Response(null, { status: 204 }); }
    if (url.includes("/reports?")) return Response.json([]);
    return Response.json([{ id: "u1", email: "synthetic@example.invalid" }]);
  });
  const response = await GET(new Request("https://www.aeocheck.co/api/cron/followup-email", { headers: { authorization: "Bearer cron-secret" } }));
  return { marks, body: await response.json() };
}

describe("follow-up email", () => {
  it("keeps a rejected email due for the next run", async () => {
    delivery.error = { message: "rate limited" };
    const { marks, body } = await run();
    expect(body.sent).toBe(0);
    expect(marks).toEqual([true, false]);
  });

  it("marks a delivered email once", async () => {
    delivery.error = null;
    const { marks, body } = await run();
    expect(body.sent).toBe(1);
    expect(marks).toEqual([true]);
  });
});
