import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(__dirname, "globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("section rules", () => {
  // A case study's body is split into several .prose parts around its
  // inline media, so an H2 right after a clip starts a part of its own.
  // Only the very first part's opening H2 drops its rule and top margin.
  it("drops the rule only for an H2 that opens the first prose part", () => {
    const rule = /([^{}]+)\{\s*margin-top:\s*0;\s*padding-top:\s*0;\s*border-top:\s*0;\s*\}/.exec(css);
    const selectors = rule![1].split(",").map((s) => s.trim());
    expect(selectors.length).toBeGreaterThan(0);
    for (const s of selectors) expect(s).toMatch(/\.prose:first-child > \.hd-2:first-child$/);
  });
});
