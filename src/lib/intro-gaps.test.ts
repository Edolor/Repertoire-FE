import { describe, it, expect } from "vitest";
import { introGaps } from "./intro-gaps";

const work = (over: Partial<Parameters<typeof introGaps>[0]> = {}) => ({
  intro: { stats: [{ value: "55" }, { value: "8 of 8" }] },
  body: "<p>We scored 55 messages and caught 8 of 8 emergencies.</p>",
  outcome: "",
  summary: "",
  stack: [],
  ...over,
});

describe("introGaps", () => {
  it("passes figures the page states, in the body or as words", () => {
    expect(introGaps(work())).toEqual([]);
    expect(introGaps(work({ body: "<p>Fifty-five messages; eight of eight caught; 55 in all.</p>" }))).toEqual([]);
  });

  it("passes a figure stated in the outcome (the dek) or a fact the page shows", () => {
    expect(introGaps(work({ body: "<p>8 of 8.</p>", outcome: "55 messages scored." }))).toEqual([]);
    expect(introGaps(work({ body: "<p>8 of 8.</p>", role: "Lead of 55" }))).toEqual([]);
  });

  it("refuses a figure found only in the summary, which the case-study page does not show", () => {
    expect(introGaps(work({ body: "<p>8 of 8.</p>", summary: "55 messages scored." }))).toEqual(["55"]);
  });
});
