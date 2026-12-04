import { describe, expect, it } from "vitest";
import { figureList, plainText, sections, splitDek } from "./article-outline";

const fig = (id: string, kind: string, label: string, title = id) =>
  `<figure id="${id}" data-figure="${kind}" data-label="${label}" data-title="${title}"></figure>`;

describe("sections", () => {
  it("lists H2s with ids in order, as plain text", () => {
    const html =
      '<div class="hd hd-2"><h2 id="a">Cost &amp; <code>time</code></h2></div><h3 id="x">Skip</h3><h2 id="b">Next</h2><h2>No id</h2>';
    expect(sections(html)).toEqual([
      { id: "a", title: "Cost & time" },
      { id: "b", title: "Next" },
    ]);
  });
});

describe("figureList", () => {
  it("keeps numbered figures only, in reading order", () => {
    const html = `${fig("table-1", "table", "Table 1")}<figure class="code-figure"></figure>${fig("fig-1", "chart", "Fig 1", "Cost &amp; time")}`;
    expect(figureList(html)).toEqual([
      { id: "table-1", label: "Table 1", title: "table-1", kind: "table" },
      { id: "fig-1", label: "Fig 1", title: "Cost & time", kind: "chart" },
    ]);
  });

  it("past the cap keeps charts, then figures, then tables, still in reading order", () => {
    const html = [
      fig("t1", "table", "Table 1"),
      fig("f1", "figure", "Fig 1"),
      fig("c1", "chart", "Fig 2"),
      fig("t2", "table", "Table 2"),
      fig("f2", "figure", "Fig 3"),
    ].join("");
    expect(figureList(html, 3).map((f) => f.id)).toEqual(["f1", "c1", "f2"]);
  });
});

describe("splitDek", () => {
  it("lifts a leading all-italic paragraph out as the dek", () => {
    const { dek, body } = splitDek("<p><em>Five builds, one result.</em></p>\n<h2>Next</h2>");
    expect(dek).toBe("Five builds, one result.");
    expect(body).toBe("<h2>Next</h2>");
  });

  it("leaves a body that opens any other way", () => {
    for (const html of ["<p>Plain <em>start</em>.</p>", "<p><em>Half</em> italic.</p>", "<p><em>One</em> and <em>two</em></p>", "<h2>x</h2><p><em>Later</em></p>"]) {
      expect(splitDek(html)).toEqual({ body: html });
    }
  });
});

describe("plainText", () => {
  it("drops tags and decodes entities", () => {
    expect(plainText("<b>A</b>&nbsp;&#x24;1 &lt;2&gt;")).toBe("A $1 <2>");
  });
});
