import { afterEach, describe, expect, it, vi } from "vitest";
import { getSupabaseServiceHeaders } from "@/lib/supabase-config";

afterEach(() => vi.unstubAllEnvs());

describe("Supabase service headers", () => {
  it("sends a new secret key on apikey only, because it is not a JWT", () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "sb_secret_synthetic");

    expect(getSupabaseServiceHeaders()).toEqual({
      apikey: "sb_secret_synthetic",
      "Content-Type": "application/json",
    });
  });

  it("keeps the bearer header for a legacy JWT key so the swap needs no downtime", () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "legacy.synthetic.jwt");

    expect(getSupabaseServiceHeaders()).toEqual({
      apikey: "legacy.synthetic.jwt",
      Authorization: "Bearer legacy.synthetic.jwt",
      "Content-Type": "application/json",
    });
  });
});
