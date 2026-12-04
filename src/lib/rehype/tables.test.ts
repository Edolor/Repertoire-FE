import { describe, it, expect } from "vitest";
import { rehypeTables } from "./tables";
import { dom, run } from "./test-utils";

const table = (cols = 2) =>
  `<table><thead><tr>${Array.from({ length: cols }, (_, i) => `<th${i ? ' align="right"' : ""}>H${i}</th>`).join("")}</tr></thead>` +
  `<tbody><tr>${Array.from({ length: cols }, (_, i) => `<td${i ? ' align="right"' : ""}>${i ? "1.5" : "a"}</td>`).join("")}</tr></tbody></table>`;

/** Paragraphs left at the top level, beside the figures. */
const looseParagraphs = (out: DocumentFragment) => [...out.children].filter((c) => c.tagName === "P");

describe("rehypeTables", () => {
  it("makes a Table: paragraph the numbered caption", () => {
    const out = dom(run(`${table()}\n<p>Table: Cost per <code>run</code>.</p>\n${table()}\n<p>Table: Second.</p>`, rehypeTables));
    const figs = out.querySelectorAll("figure.table-figure");
    expect(figs).toHaveLength(2);
    expect(figs[0].id).toBe("table-1");
    expect(figs[0].getAttribute("data-label")).toBe("Table 1");
    expect(figs[0].querySelector("figcaption")!.textContent).toBe("Table 1 Cost per run.");
    expect(figs[0].querySelector("figcaption code")).not.toBeNull();
    expect(figs[1].querySelector(".fig-num")!.textContent).toBe("Table 2");
    expect(looseParagraphs(out)).toHaveLength(0);
  });

  it("numbers only captioned tables, and names each for the rail", () => {
    const html = `${table()}<p>Table: First. More words.</p>${table()}${table()}<p>Table: Third.</p>`;
    const figs = dom(run(html, rehypeTables)).querySelectorAll("figure.table-figure");
    expect([...figs].map((f) => f.getAttribute("data-label"))).toEqual(["Table 1", null, "Table 2"]);
    expect(figs[0].getAttribute("data-title")).toBe("First");
    expect(figs[2].id).toBe("table-2");
  });

  it("leaves a table without a caption unnumbered", () => {
    const out = dom(run(`${table()}<p>Not a caption.</p>`, rehypeTables));
    const fig = out.querySelector("figure")!;
    expect(fig.id).toBe("");
    expect(fig.querySelector("figcaption")).toBeNull();
    expect(out.querySelector("p")!.textContent).toBe("Not a caption.");
  });

  it("only takes a paragraph that starts with Table: as the caption", () => {
    const out = dom(run(`${table()}<p>See Table: the one above.</p>`, rehypeTables));
    expect(out.querySelector("figcaption")).toBeNull();
    expect(looseParagraphs(out).map((p) => p.textContent)).toEqual(["See Table: the one above."]);
  });

  it("marks right-aligned columns numeric", () => {
    const out = dom(run(table(), rehypeTables));
    expect(out.querySelector("td[align=right]")!.classList.contains("num")).toBe(true);
    expect(out.querySelector("td:not([align])")!.classList.contains("num")).toBe(false);
  });

  it("breaks tables of five or more columns out to the wide measure", () => {
    expect(dom(run(table(4), rehypeTables)).querySelector("figure")!.classList.contains("fig-wide")).toBe(false);
    expect(dom(run(table(5), rehypeTables)).querySelector("figure")!.classList.contains("fig-wide")).toBe(true);
  });

  it("puts a charted table's caption inside its Data disclosure, unnumbered", () => {
    const html = `<details class="chart-data"><summary>Data</summary>${table()}</details><p>Table: Source notes.</p>`;
    const out = dom(run(html, rehypeTables));
    expect(out.querySelector("details .chart-data-caption")!.textContent).toBe("Source notes.");
    expect(out.querySelector("figure")).toBeNull();
    expect(looseParagraphs(out)).toHaveLength(0);
  });
});
