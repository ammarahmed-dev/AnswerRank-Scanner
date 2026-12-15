import { describe, expect, it } from "vitest";
import { checkPastedSchema } from "@/lib/schema-paste";
import { checkSchema } from "@/lib/schema-check";

const good = { name: "Where?", acceptedAnswer: { text: "Here." } };
function review(mainEntity: unknown) {
  const json = JSON.stringify({ "@type": "FAQPage", mainEntity });
  const pasted = checkPastedSchema(json);
  expect(checkSchema(`<script type="application/ld+json">${json}</script>`)).toEqual(pasted);
  expect(pasted.blocks[0].valid).toBe(true);
  return pasted.entities[0].missingRequired;
}

describe("FAQ inline text in pasted code and fetched HTML", () => {
  it.each([false, 0, 42, {}, { "@value": false }, { "@value": " " }, [" ", null], { "@id": "#external" }])("rejects non-text or blank values %j", value => {
    expect(review({ ...good, name: value })[0]).toContain("Question 1: check name");
    expect(review([good, { ...good, acceptedAnswer: { text: value } }])[0]).toContain("Question 2: check answer text");
  });
  it.each([false, 0, true, "question"])("cannot pass a scalar mainEntity %j", value => {
    expect(review(value)[0]).toContain("Question 1");
  });
  it("checks each inline answer and allows a repaired multilingual list", () => {
    const question = { name: [{ "@value": "Where?", "@language": "en" }], acceptedAnswer: [
      { text: ["Here.", "Ici."] }, { text: { "@value": "", "@language": "de" } },
    ] };
    expect(review(question)[0]).toContain("Question 1: check answer text");
    question.acceptedAnswer[1] = { text: { "@value": "Hier.", "@language": "de" } };
    expect(review(question)).toEqual([]);
  });
  it("counts affected questions once and bounds feedback without echoing input", () => {
    const issues = review([good, ...Array(100).fill({ name: {}, acceptedAnswer: { text: false, marker: "private" } })]);
    expect(issues).toEqual(["100 questions need review. Question 2: check name and answer text."]);
  });
  it("still requires mainEntity and accepts a single inline pair", () => {
    expect(review([])).toEqual(["mainEntity"]);
    expect(review(good)).toEqual([]);
  });
});
