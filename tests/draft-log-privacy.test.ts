import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const topic = JSON.stringify({
  site: "https://example.invalid", blogBasePath: "/blog/",
  pillars: [{ id: "example", hubSlug: "sample" }],
  slots: [{ slug: "sample", title: "Sample", status: "planned", pillar: "example", role: "hub", tier: 1 }],
});

function run(mode: string) {
  const cwd = mkdtempSync(join(tmpdir(), "draft-test-"));
  try {
    mkdirSync(join(cwd, "content"));
    const map = join(cwd, "content/topical-map.json");
    const output = join(cwd, "output");
    const draft = join(cwd, "content/blog/sample.mdx");
    writeFileSync(map, mode === "map" ? "private-canary" : topic);
    const stub = join(cwd, "stub.cjs");
    writeFileSync(stub, `
      let calls = 0;
      global.fetch = async () => {
        if (++calls > 1) process.exit(99);
        const mode = process.env.MODE;
        if (mode === "network") throw new Error("private-canary");
        if (mode === "json") return new Response("private-canary");
        if (mode === "shape") return Response.json({content:"private-canary"});
        if (mode === "success" || mode === "frontmatter") {
          const text = mode === "success" ? "---\\ntitle: Sample\\n---\\nExample" : "private-canary";
          return Response.json({content:[{type:"text",text}]});
        }
        return new Response("private-canary", {status: Number(mode)});
      };
    `);
    const result = spawnSync(process.execPath, ["--require", stub, resolve("scripts/generate-draft.mjs")], {
      cwd, encoding: "utf8", timeout: 8000,
      env: { NODE_ENV: "test", MODE: mode, ANTHROPIC_API_KEY: "private-canary", GITHUB_OUTPUT: output,
        TARGET_SLUG: mode === "target" ? "private-canary" : "sample" },
    });
    expect(result.stdout + result.stderr).not.toMatch(/private-canary|at .*generate-draft/);
    if (mode === "success") {
      expect(result.status).toBe(0);
      expect(readFileSync(draft, "utf8")).toBe("---\ntitle: Sample\n---\nExample");
      expect(JSON.parse(readFileSync(map, "utf8")).slots[0].status).toBe("drafted");
      expect(readFileSync(output, "utf8")).toBe("slug=sample\ntitle=Sample\n");
    } else {
      expect(result.status).toBe(1);
      expect(result.stderr.trim()).toMatch(/^Draft failed: [^\n]+$/);
      if (/^\d+$/.test(mode)) expect(result.stderr).toContain("HTTP " + mode);
      expect(existsSync(output) || existsSync(draft)).toBe(false);
      expect(readFileSync(map, "utf8")).toBe(mode === "map" ? "private-canary" : topic);
    }
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

describe("Content Draft CLI", () => {
  it.each(["401", "429", "503", "network", "json", "shape", "frontmatter", "target", "map"])(
    "reports %s failures without disclosing inputs or advancing the topic", run,
  );
  it("preserves a successful draft and review outputs", () => run("success"));
});
