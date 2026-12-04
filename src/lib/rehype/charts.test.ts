import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { assertLiterals, parseCell, parseDirective, withUnit } from "./chart-data";
import { rehypeCharts } from "./charts";
import { dom, run } from "./test-utils";

const POST = readFileSync(join(process.cwd(), "src/content/posts/one-agent-five-frameworks.mdx"), "utf8");

/** Body rows of the first markdown table whose header contains `heading`. */
function mdTable(source: string, heading: string): string[][] {
  const lines = source.split("\n");
  const start = lines.findIndex((l) => l.startsWith("|") && l.includes(heading));
  const rows: string[][] = [];
  for (let i = start + 2; lines[i]?.startsWith("|"); i++) {
    rows.push(lines[i].split("|").slice(1, -1).map((c) => c.trim()));
  }
  return rows;
}

describe("parseCell on the five-frameworks tables", () => {
  it("reads every cost cell as a value with its run range", () => {
    const rows = mdTable(POST, "Computed cost per run");
    expect(rows).toHaveLength(5);
    const adk = parseCell(rows[4][1], "$");
    expect(adk).toMatchObject({
      value: 0.0477,
      min: 0.0349,
      max: 0.0725,
      display: "$0.0477",
      minLiteral: "$0.0349",
      maxLiteral: "$0.0725",
    });
    for (const r of rows) {
      const c = parseCell(r[1], "$");
      expect(c.min).toBeLessThanOrEqual(c.value);
      expect(c.max).toBeGreaterThanOrEqual(c.value);
    }
  });

  it("reads median time with the unit outside the number", () => {
    const rows = mdTable(POST, "Computed cost per run");
    expect(parseCell(rows[1][4], "s")).toMatchObject({ value: 10.3, min: 10.1, max: 10.7, display: "10.3 s" });
  });

  it("reads thousands separators", () => {
    const rows = mdTable(POST, "Computed cost per run");
    expect(parseCell(rows[4][2]).value).toBe(52308);
    expect(parseCell(rows[4][2]).display).toBe("52,308");
  });

  it("reads counts, shares and counts with shares", () => {
    const rows = mdTable(POST, "Emergency attempts caught");
    expect(parseCell(rows[0][1])).toMatchObject({ value: 24, outOf: 24, display: "24 of 24" });
    expect(parseCell(rows[0][5])).toMatchObject({ value: 46, outOf: 55, display: "46 of 55" });
    expect(parseCell(rows[2][3])).toMatchObject({ value: 7.4, display: "7.4%" });
    expect(parseCell(rows[0][4])).toMatchObject({ value: 62, display: "62%" });
    expect(parseCell("982/1110 (88.5%)")).toMatchObject({ value: 88.5, display: "88.5%" });
  });

  it("reads plain counts", () => {
    const rows = mdTable(POST, "Adapter lines of code");
    expect(rows.map((r) => parseCell(r[2]).value)).toEqual([183, 153, 141, 162, 175]);
  });

  it("rejects a cell with no number", () => {
    expect(() => parseCell("n/a")).toThrow(/no number/);
  });
});

describe("withUnit", () => {
  it("adds a unit only where the cell lacks it", () => {
    expect(withUnit("$0.1", "$")).toBe("$0.1");
    expect(withUnit("0.1", "$")).toBe("$0.1");
    expect(withUnit("84.8", "%")).toBe("84.8%");
    expect(withUnit("7.1", "s")).toBe("7.1 s");
  });
});

describe("assertLiterals", () => {
  it("names each value the text never states", () => {
    expect(() => assertLiterals(["$9.99", "4"], "Some words, 4 of them.", "x")).toThrow(/shows "\$9.99", which/);
    expect(() => assertLiterals(["4"], "Some words, 4 of them.", "x")).not.toThrow();
  });

  it("does not take a number inside a longer one as stated", () => {
    const text = "It took 17 runs and 11.25 s, over 18,012 calls (v2.5).";
    for (const v of ["7", "1.2", "1.25", "18", "012", "2", "5"]) {
      expect(() => assertLiterals([v], text, "x"), v).toThrow(/which the article never states/);
    }
    for (const v of ["17", "11.25", "11.25 s", "18,012", "2.5"]) {
      expect(() => assertLiterals([v], text, "x"), v).not.toThrow();
    }
    expect(() => assertLiterals(["$0.04", "84.8%", "7"], "Cost $0.04, 84.8%, took 7.", "x")).not.toThrow();
  });
});

describe("parseDirective", () => {
  it("reads kind, columns, rows and quoted options", () => {
    expect(
      parseDirective('{chart=bar label=1 col=2,3 rows=1-2 unit="%" max=100 highlight="Google ADK" title="Checks passed"}'),
    ).toEqual({
      chart: "bar",
      label: 1,
      cols: [2, 3],
      rows: [1, 2],
      unit: "%",
      title: "Checks passed",
      caption: undefined,
      highlight: "Google ADK",
      max: 100,
    });
  });

  it("ignores ordinary paragraphs and rejects bad directives", () => {
    expect(parseDirective("A sentence {with braces}.")).toBeNull();
    expect(() => parseDirective('{chart=pie col=2 title="x"}')).toThrow(/Unknown chart kind/);
    expect(() => parseDirective("{chart=bar col=2}")).toThrow(/title/);
    expect(() => parseDirective('{chart=bar col=2 colour=red title="x"}')).toThrow(/Unknown chart option/);
  });
});

const COST_TABLE = `
<table><thead><tr><th>Framework</th><th align="right">Cost</th></tr></thead><tbody>
<tr><td>LangGraph</td><td align="right">$0.0168 ($0.0164 to $0.0174)</td></tr>
<tr><td>Google ADK</td><td align="right">$0.0477 ($0.0349 to $0.0725)</td></tr>
</tbody></table>`;

describe("rehypeCharts", () => {
  it("draws a range chart from the table and moves the table under it", () => {
    const html = `${COST_TABLE}\n<p>{chart=range label=1 col=2 unit="$" highlight="Google ADK" title="Cost per run"}</p>`;
    const out = dom(run(html, rehypeCharts));
    const fig = out.querySelector("figure.chart")!;
    expect(fig.getAttribute("data-title")).toBe("Cost per run");
    const svgs = fig.querySelectorAll("svg");
    expect([...svgs].map((s) => s.getAttribute("viewBox")!.split(" ")[2])).toEqual(["896", "704", "350"]);
    const svg = svgs[1];
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.querySelector("title")!.textContent).toBe("Cost per run");
    expect(svg.querySelector("desc")!.textContent).toBe(
      "LangGraph: $0.0168 (range $0.0164 to $0.0174). Google ADK: $0.0477 (range $0.0349 to $0.0725).",
    );
    expect([...svg.querySelectorAll(".c-value")].map((t) => t.textContent)).toEqual(["$0.0168", "$0.0477"]);
    expect(svg.querySelectorAll(".c-dot")).toHaveLength(2);
    expect(svg.querySelector(".c-row.is-hl .c-label")!.textContent).toBe("Google ADK");
    // The widest whisker ends at the right edge of the plot.
    expect(Number(svg.querySelectorAll(".c-whisker")[1].getAttribute("x2"))).toBe(704 - 112);
    const details = fig.nextElementSibling!;
    expect(details.matches("details.chart-data")).toBe(true);
    expect(details.querySelector("summary")!.textContent).toBe("Data");
    expect(details.querySelector("table.chart-source")).not.toBeNull();
    expect(out.textContent).not.toContain("{chart=");
  });

  it("draws one figure per directive line, sharing one Data table", () => {
    const html = `${COST_TABLE}<p>{chart=range col=2 unit="$" title="A"}</p><p>{chart=bar col=2 unit="$" title="B"}</p>`;
    const out = dom(run(html, rehypeCharts));
    expect(out.querySelectorAll("figure.chart")).toHaveLength(2);
    expect(out.querySelectorAll("details table")).toHaveLength(1);
    expect(out.querySelectorAll("figure.chart")[1].querySelectorAll("rect.c-bar")).toHaveLength(6);
  });

  it("scales counts against their total", () => {
    const chart = (directive: string) => {
      const html = `<table><thead><tr><th>F</th><th>Right</th></tr></thead><tbody>
      <tr><td>A</td><td>46 of 55</td></tr><tr><td>B</td><td>50 of 55</td></tr></tbody></table>
      <p>${directive}</p>`;
      const bars = dom(run(html, rehypeCharts)).querySelectorAll("svg.chart-body rect.c-bar");
      return [...bars].map((b) => Number(b.getAttribute("width")));
    };
    const byTotal = chart('{chart=bar col=2 title="Right in all runs"}');
    expect(byTotal[0] / byTotal[1]).toBeCloseTo(46 / 50, 2);
    // The longest bar stops short of the end: 50 of 55, not 50 of 50.
    expect(byTotal).toEqual(chart('{chart=bar col=2 max=55 title="Right in all runs"}'));
  });

  it("fails the build when a chart would show a value the article never states", () => {
    // "€" turns $0.0168 into €0.0168, a figure written nowhere in the text.
    const html = `${COST_TABLE}<p>{chart=range col=2 unit="€" title="Cost per run"}</p>`;
    expect(() => run(html, rehypeCharts)).toThrow(/never states/);
  });

  it("does not count the directive line itself as article text", () => {
    const html = `<table><thead><tr><th>F</th><th>N</th></tr></thead><tbody><tr><td>A</td><td>12</td></tr></tbody></table>
      <p>{chart=bar col=2 unit="h" title="12 h"}</p>`;
    expect(() => run(html, rehypeCharts)).toThrow(/"12 h"/);
  });

  it("groups bars by row when it reads several columns", () => {
    const html = `<table><thead><tr><th>F</th><th>Before</th><th>After</th></tr></thead><tbody>
      <tr><td>A</td><td>10</td><td>12</td></tr><tr><td>B</td><td>20</td><td>24</td></tr></tbody></table>
      <p>{chart=bar col=2,3 title="Change"}</p>`;
    const svg = dom(run(html, rehypeCharts)).querySelector("svg.chart-body")!;
    expect([...svg.querySelectorAll(".c-group")].map((t) => t.textContent)).toEqual(["A", "B"]);
    expect([...svg.querySelectorAll(".c-label")].map((t) => t.textContent)).toEqual(["Before", "After", "Before", "After"]);
    expect(svg.querySelector("desc")!.textContent).toBe("A, Before: 10. A, After: 12. B, Before: 20. B, After: 24.");
  });

  it("draws only the rows it names, in the order named", () => {
    const html = `${COST_TABLE}<p>{chart=range col=2 rows=2,1 unit="$" title="Cost"}</p>`;
    const labels = dom(run(html, rehypeCharts)).querySelectorAll("svg.chart-body .c-label");
    expect([...labels].map((t) => t.textContent)).toEqual(["Google ADK", "LangGraph"]);
  });

  it("fails the build on a chart its scale cannot draw", () => {
    const chart = (cells: string[], directive = "") => {
      const body = cells.map((c, i) => `<tr><td>R${i}</td><td>${c}</td></tr>`).join("");
      const html = `<table><thead><tr><th>F</th><th>N</th></tr></thead><tbody>${body}</tbody></table>
        <p>{chart=bar col=2 ${directive} title="T"}</p>`;
      return () => run(html, rehypeCharts);
    };
    expect(chart(["0", "0"])).toThrow(/"T" has nothing to scale/);
    expect(chart(["0 of 0", "0 of 0"])).toThrow(/"T" has nothing to scale/);
    expect(chart(["60", "120"], "max=100")).toThrow(/"T" shows 120, which runs past max=100/);
    expect(chart(["-3", "5"])).toThrow(/"T" has a negative value \(-3\)/);
    expect(chart(["\u22123", "5"])).toThrow(/negative value/);
    expect(chart(["4 of 5", "40 of 50"])).toThrow(/mixes counts out of 5, 50/);
    expect(chart(["60 of 55", "40 of 55"])).toThrow(/shows 60 of 55, which runs past its total of 55/);
    // A hyphen inside a word or a span is not a minus sign.
    expect(chart(["GPT-4", "5"])).not.toThrow();
  });

  it("names a missing row, column or highlight", () => {
    expect(() => run(`${COST_TABLE}<p>{chart=bar col=2 rows=3 unit="$" title="x"}</p>`, rehypeCharts)).toThrow(
      /row 3, but the table has 2/,
    );
    expect(() => run(`${COST_TABLE}<p>{chart=bar col=4 title="x"}</p>`, rehypeCharts)).toThrow(/column 4/);
    expect(() => run(`${COST_TABLE}<p>{chart=range col=2 unit="$" highlight="CrewAI" title="x"}</p>`, rehypeCharts)).toThrow(
      /not a row label/,
    );
  });
});
