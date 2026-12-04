import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import postcss, { type AtRule, type Rule } from "postcss";

// Charts and flows ship one SVG per width and let @container pick one.
// This reads globals.css and works out which drawing a given container
// width shows, the way a browser applies the rules in order.
const root = postcss.parse(readFileSync(join(__dirname, "globals.css"), "utf8"));

/** Does a container query like "(width < 560px)" or "(min-width: 560px) and (max-width: 859.98px)" hold at w? */
function holds(params: string, w: number): boolean {
  return params.split(/\s+and\s+/).every((part) => {
    const range = /\(width\s*(<|<=|>|>=)\s*([\d.]+)px\)/.exec(part);
    if (range) {
      const n = Number(range[2]);
      return { "<": w < n, "<=": w <= n, ">": w > n, ">=": w >= n }[range[1] as "<"];
    }
    const minmax = /\((min|max)-width:\s*([\d.]+)px\)/.exec(part);
    if (minmax) return minmax[1] === "min" ? w >= Number(minmax[2]) : w <= Number(minmax[2]);
    throw new Error(`Unread container query: ${params}`);
  });
}

/** Classes among `variants` whose display ends up other than none at width w (null: no container queries). */
function shown(variants: string[], w: number | null): string[] {
  const display: Record<string, string> = {};
  root.walkRules((rule: Rule) => {
    const parent = rule.parent as AtRule | undefined;
    const inContainer = parent?.type === "atrule" && parent.name === "container";
    if (inContainer && (w === null || !holds(parent.params, w))) return;
    if (rule.parent?.type === "atrule" && (rule.parent as AtRule).name === "media") return;
    const decl = rule.nodes.find((n) => n.type === "decl" && n.prop === "display");
    if (!decl || decl.type !== "decl") return;
    // ".chart-svg" sets every chart drawing; ".chart-body" sets one.
    const all = `.${variants[0].split("-")[0]}-svg`;
    for (const sel of rule.selectors) {
      if (sel === all) variants.forEach((v) => (display[v] = decl.value));
      else if (variants.includes(sel.slice(1))) display[sel.slice(1)] = decl.value;
    }
  });
  return variants.filter((v) => display[v] && display[v] !== "none");
}

const chart = ["chart-narrow", "chart-body", "chart-wide"];
const flow = ["flow-stacked", "flow-across"];

describe("chart and flow drawings", () => {
  it("show the body chart and the across flow where container queries are not supported", () => {
    expect(shown(chart, null)).toEqual(["chart-body"]);
    expect(shown(flow, null)).toEqual(["flow-across"]);
  });

  it("show exactly one chart drawing at every width, the breakpoints and the fractions around them included", () => {
    const expected = (w: number) => (w < 560 ? "chart-narrow" : w < 860 ? "chart-body" : "chart-wide");
    for (const w of [320, 559, 559.98, 559.984375, 559.99, 560, 560.5, 700, 859.98, 859.99, 860, 1200]) {
      expect([w, shown(chart, w)]).toEqual([w, [expected(w)]]);
    }
  });

  it("show exactly one flow drawing at every width", () => {
    for (const w of [320, 559.98, 559.99, 560, 900]) {
      expect([w, shown(flow, w)]).toEqual([w, [w < 560 ? "flow-stacked" : "flow-across"]]);
    }
  });
});
