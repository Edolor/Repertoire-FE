import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(__dirname, "globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** The body of the first @media block with this query. */
function block(query: string) {
  const head = `@media ${query} {`;
  const at = css.indexOf(head);
  if (at < 0) return "";
  let depth = 0;
  for (let i = at + head.length - 1; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) return css.slice(at + head.length, i);
  }
  return "";
}

describe("forced colors (high contrast)", () => {
  it("comes after the chart and flow rules it overrides", () => {
    expect(css.indexOf("@media (forced-colors: active)")).toBeGreaterThan(css.indexOf(".flow-svg .f-node {"));
  });

  const forced = block("(forced-colors: active)");

  it("draws chart and flow text and marks in the system text colour", () => {
    expect(forced).toMatch(/\.chart-svg,\s*\.flow-svg\s*\{[^}]*forced-color-adjust:\s*none/);
    const text = /\.chart-svg text,([^{]*)\{([^}]*)\}/.exec(forced);
    expect(text?.[2]).toMatch(/fill:\s*CanvasText/);
    // The classed text rules outrank a bare "text" selector, so each is named.
    for (const s of [".chart-svg .c-value", ".chart-svg .c-group", ".flow-svg .f-name", ".flow-svg .f-label"]) {
      expect(text?.[1], s).toContain(s);
    }
    expect(forced).toMatch(/\.chart-svg \.c-bar,\s*\.chart-svg \.c-dot\s*\{[^}]*fill:\s*CanvasText/);
    expect(forced).toMatch(/\.flow-svg \.f-line,\s*\.flow-svg \.f-tick\s*\{[^}]*stroke:\s*CanvasText/);
  });

  it("shows the highlighted mark in the system highlight colour", () => {
    expect(forced).toMatch(/\.is-hl \.c-bar,\s*\.chart-svg \.is-hl \.c-dot\s*\{[^}]*fill:\s*Highlight/);
    expect(forced).toMatch(/\.is-hl \.c-whisker,\s*\.chart-svg \.is-hl \.c-cap\s*\{[^}]*stroke:\s*Highlight/);
  });

  it("marks the rail's current row with more than colour", () => {
    expect(forced).toMatch(/\.rail-row\.is-active \.rail-title\s*\{[^}]*text-decoration:\s*underline/);
  });
});
