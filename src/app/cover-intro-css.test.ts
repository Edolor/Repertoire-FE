import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(__dirname, "globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** The body of every top-level @media block with exactly this query. */
const blocks = (query: string) => {
  const out: string[] = [];
  const head = `@media ${query} {`;
  for (let at = css.indexOf(head); at >= 0; at = css.indexOf(head, at + 1)) {
    let depth = 0;
    for (let i = at + head.length - 1; i < css.length; i++) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}" && --depth === 0) {
        out.push(css.slice(at + head.length, i));
        break;
      }
    }
  }
  return out.join("\n");
};

describe("flagship cover frame", () => {
  it("stacks the card and the clip in one cell, so the frame grows to the card", () => {
    const motion = blocks("(prefers-reduced-motion: no-preference)");
    expect(motion).toMatch(/\.cover-intro\s*\{[^}]*display:\s*grid/);
    expect(motion).toMatch(/\.cover-intro\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    expect(motion).toMatch(/\.cover-intro > \*\s*\{[^}]*grid-area:\s*1 \/ 1/);
  });

  it("caps the frame from 768px as a minimum, never a fixed height that cuts the card", () => {
    const wide = blocks("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    expect(wide).toMatch(/\.cover-intro\s*\{[^}]*min-height:\s*min\(440px,\s*52vh\)/);
    expect(wide).not.toMatch(/\.cover-intro\s*\{[^}]*[^-]height:/);
  });
});
