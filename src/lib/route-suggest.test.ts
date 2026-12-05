import { describe, expect, it } from "vitest";
import { editDistance, suggestRoutes, SUGGEST_THRESHOLD } from "./route-suggest";
import { ROUTE_CANDIDATES } from "./route-candidates";

const top = (path: string) => suggestRoutes(path, ROUTE_CANDIDATES)[0]?.href;

describe("suggestRoutes against the real site index", () => {
  it("finds the case study behind a dropped letter", () => {
    expect(top("/work/reelkt")).toBe("/work/reelkit");
  });

  it("finds the post behind a missing plural", () => {
    expect(top("/writing/one-agent-five-framework")).toBe("/writing/one-agent-five-frameworks");
  });

  it("maps old section names onto the ones that exist", () => {
    expect(top("/blog/one-agent-five-frameworks")).toBe("/writing/one-agent-five-frameworks");
    expect(top("/projects/reelkit")).toBe("/work/reelkit");
  });

  it("corrects a typo in a bare section", () => {
    expect(top("/wrting")).toBe("/writing");
    expect(top("/abuot")).toBe("/about");
  });

  it("finds a slug from its first word", () => {
    expect(top("/work/cipher")).toBe("/work/cipherwhisperer");
  });

  it("ignores case, trailing slashes and escapes", () => {
    expect(top("/Work/ReelKt/")).toBe("/work/reelkit");
    expect(top("/work/reel%6Bt")).toBe("/work/reelkit");
  });

  it("returns nothing for a path that matches nothing", () => {
    expect(suggestRoutes("/this-does-not-exist", ROUTE_CANDIDATES)).toEqual([]);
    expect(suggestRoutes("/", ROUTE_CANDIDATES)).toEqual([]);
  });

  it("returns at most three, best first, all above the threshold", () => {
    const out = suggestRoutes("/writing/one-agent-five-framework", ROUTE_CANDIDATES);
    expect(out.length).toBeLessThanOrEqual(3);
    expect(out.every((s) => s.score >= SUGGEST_THRESHOLD)).toBe(true);
    expect([...out].sort((a, b) => b.score - a.score)).toEqual(out);
  });

  it("only gives a perfect score to an exact match", () => {
    expect(suggestRoutes("/work/reelkit", ROUTE_CANDIDATES)[0].score).toBe(1);
    expect(suggestRoutes("/work/reelkt", ROUTE_CANDIDATES)[0].score).toBeLessThan(1);
  });
});

describe("editDistance", () => {
  it("counts an adjacent swap as one edit", () => {
    expect(editDistance("abuot", "about")).toBe(1);
    expect(editDistance("kitten", "sitting")).toBe(3);
    expect(editDistance("", "abc")).toBe(3);
  });
});
