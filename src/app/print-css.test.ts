import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(__dirname, "globals.css"), "utf8");

/** The body of every @media print block, braces balanced. */
function printRules(): string {
  const out: string[] = [];
  for (let at = css.indexOf("@media print"); at >= 0; at = css.indexOf("@media print", at + 1)) {
    let depth = 0;
    let i = css.indexOf("{", at);
    const start = i;
    for (; i < css.length; i++) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}" && --depth === 0) break;
    }
    out.push(css.slice(start + 1, i));
  }
  return out.join("\n");
}

/** The declarations of the print rule whose selector list names `selector`. */
function ruleFor(selector: string): string {
  const rules = printRules().split("}");
  const hit = rules.find((r) => r.split("{")[0].split(",").some((s) => s.trim() === selector));
  return hit?.split("{")[1] ?? "";
}

describe("print styles", () => {
  it("print charts below the fold fully drawn", () => {
    expect(ruleFor(".chart.will-draw .c-bar")).toMatch(/transform:\s*none\s*!important/);
    expect(ruleFor(".chart.will-draw .c-value")).toMatch(/opacity:\s*1\s*!important/);
  });

  it("leave out the reading controls", () => {
    for (const s of [".article-rail", ".chapter-bar", ".code-copy", ".hd-anchor", ".back-to-top", ".assistant-dock", ".cover-intro-toggle"]) {
      expect(ruleFor(s), s).toMatch(/display:\s*none\s*!important/);
    }
  });

  it("print each margin note once, after its paragraph", () => {
    expect(ruleFor(".prose .mnote-float")).toMatch(/display:\s*none\s*!important/);
    expect(ruleFor(".prose .mnote-inline")).toMatch(/display:\s*block\s*!important/);
  });
});
