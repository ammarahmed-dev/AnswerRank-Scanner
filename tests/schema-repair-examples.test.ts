import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { describe, expect, it } from "vitest";
import { schemaRepairExamples } from "@/lib/schema-repair-examples";
import { checkPastedSchema } from "@/lib/schema-paste";
import SchemaChecker from "@/app/tools/schema-checker/SchemaChecker";

describe("runnable schema repair examples", () => {
  it("repairs syntax without pretending all optional fields are complete", () => {
    const example = schemaRepairExamples[0];
    expect(checkPastedSchema(example.broken).blocks[0].valid).toBe(false);
    const fixed = checkPastedSchema(example.fixed);
    expect(fixed.blocks[0].valid).toBe(true);
    expect(fixed.entities[0].missingRequired).toEqual([]);
    expect(fixed.entities[0].missingRecommended.length).toBeGreaterThan(0);
  });
  it("restores exactly the displayed FAQ answer through the actual nested check", () => {
    const example = schemaRepairExamples[1];
    expect(checkPastedSchema(example.broken).entities[0].missingRequired).toEqual(["1 question needs review. Question 1: check answer text."]);
    expect(checkPastedSchema(example.fixed).entities[0].missingRequired).toEqual([]);
    const answer = JSON.parse(example.fixed).mainEntity[0].acceptedAnswer.text;
    expect(example.repair).toContain(answer);
    const broken = JSON.parse(example.broken);
    broken.mainEntity[0].acceptedAnswer.text = answer;
    expect(broken).toEqual(JSON.parse(example.fixed));
  });
  it("changes only the identified graph field, leaving the neighbor unassessed", () => {
    const example = schemaRepairExamples[2];
    const before = checkPastedSchema(example.broken);
    const after = checkPastedSchema(example.fixed);
    expect(before.entities[0]).toMatchObject({ missingRequired: ["url"], source: { block: 1, pointer: "/@graph/0" } });
    expect(after.entities[0].missingRequired).toEqual([]);
    expect(after.entities[1]).toEqual(before.entities[1]);
    expect(after.entities[1].rulesChecked).toBe(false);
    const fixed = JSON.parse(example.fixed);
    delete fixed["@graph"][0].url;
    expect(fixed).toEqual(JSON.parse(example.broken));
  });
  it("renders every exact example inertly on the canonical checker, excluding embedded and FAQ variants", () => {
    const html = renderToStaticMarkup(createElement(SchemaChecker));
    const $ = load(html);
    expect($("#schema-repair-examples details")).toHaveLength(3);
    expect($("script")).toHaveLength(0);
    for (const example of schemaRepairExamples) {
      const codes = $(`#repair-${example.id} pre code`);
      expect(codes.eq(0).text()).toBe(example.broken);
      expect(codes.eq(1).text()).toBe(example.fixed);
      expect($(`#repair-${example.id} a`).attr("href")).toBe(example.source);
    }
    for (const props of [{ focus: "faq" as const }, { localOnly: true, initialCode: "{}" }]) {
      expect(renderToStaticMarkup(createElement(SchemaChecker, props))).not.toContain('id="schema-repair-examples"');
    }
  });
});
