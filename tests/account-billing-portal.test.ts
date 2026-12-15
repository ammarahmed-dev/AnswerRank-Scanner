import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/account/route";

vi.mock("@/lib/auth-server", () => ({
  getAuthContext: async () => ({ user: { id: "fixture", email: "fixture@example.invalid" }, plan: "pro" }),
}));
vi.mock("@/lib/supabase-config", () => ({
  hasSupabaseConfig: () => true,
  getSupabaseServerUrl: () => "https://db.test",
  getSupabaseServiceHeaders: () => ({}),
}));
vi.mock("@/lib/usage-limits", () => ({ getUsageCount: () => 0, getPlanLimit: () => 0 }));

afterEach(() => vi.unstubAllGlobals());

const portal = "https://aeocheck.lemonsqueezy.com/billing";

it.each([
  ["expired", "123", portal + "?expires=1&signature=fixture-only", portal],
  ["missing signed link", "123", null, portal],
  ["legacy link", null, "https://app.lemonsqueezy.com/legacy?signature=fixture-only", portal],
  ["untrusted destination", "123", "https://example.invalid/", portal],
  ["no billing association", null, null, null],
])("uses only the public billing entry for %s", async (_, subscription, stored, expected) => {
  const db = vi.fn(async (input: string) => {
    const url = new URL(input);
    expect(url.origin).toBe("https://db.test");
    if (url.pathname !== "/rest/v1/profiles") return Response.json([]);
    expect(url.searchParams.get("id")).toBe("eq.fixture");
    const row = {
      lemonsqueezy_subscription_id: subscription,
      lemonsqueezy_portal_url: stored,
      onetime_scan_count: 2,
    };
    const fields = url.searchParams.get("select")?.split(",");
    return Response.json([Object.fromEntries(Object.entries(row).filter(([key]) => fields?.includes(key)))]);
  });
  vi.stubGlobal("fetch", db);
  const response = await GET(new Request("https://example.invalid/api/account"));
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.profile).toMatchObject({ portalUrl: expected, plan: "pro", onetimeScanCount: 2 });
  expect(JSON.stringify(body)).not.toContain("fixture-only");
  expect(body.profile).not.toHaveProperty("lemonsqueezy_subscription_id");
});
