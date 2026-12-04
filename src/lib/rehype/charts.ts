/**
 * A table followed by one or more directive lines becomes a chart:
 *
 *   | Framework | Cost |
 *   |---|--:|
 *   | LangGraph | $0.0168 ($0.0164 to $0.0174) |
 *
 *   {chart=range label=1 col=2 unit="$" title="Cost per run"}
 *
 * The numbers are read from the table cells, never typed twice, and the build
 * fails if a value the chart shows is not written in the article. The table
 * itself moves into a "Data" disclosure under the chart(s).
 */
import type { ElementContent, Root, RootContent } from "hast";
import { addClass, el, elementChildren, isEl, nextSibling, paragraphText, spacedText, text, textOf, type Element } from "./hast";
import { assertLiterals, literalsOf, parseCell, parseDirective, type Directive } from "./chart-data";
import { renderChart, type ChartSpec, type Row } from "./chart-svg";

function tableRows(table: Element) {
  const sections = elementChildren(table);
  const head = sections.find((s) => s.tagName === "thead");
  const body = sections.find((s) => s.tagName === "tbody");
  const cells = (tr: Element) => elementChildren(tr).filter((c) => isEl(c, "td", "th")).map((c) => textOf(c));
  return {
    header: head ? cells(elementChildren(head)[0]) : [],
    body: body ? elementChildren(body).filter((r) => r.tagName === "tr").map(cells) : [],
  };
}

export function buildSpec(table: Element, d: Directive, id: string): ChartSpec {
  const { header, body } = tableRows(table);
  const pick = d.rows ?? body.map((_, i) => i + 1);
  const width = header.length || body[0]?.length || 0;
  for (const c of [d.label, ...d.cols]) {
    if (c > width) throw new Error(`Chart "${d.title}" reads column ${c}, but the table has ${width}.`);
  }
  const rows: Row[] = pick.map((r) => {
    const cells = body[r - 1];
    if (!cells) throw new Error(`Chart "${d.title}" reads row ${r}, but the table has ${body.length}.`);
    const label = cells[d.label - 1];
    return {
      label,
      highlight: Boolean(d.highlight) && label === d.highlight,
      series: d.cols.map((c) => ({ name: header[c - 1] ?? "", cell: parseCell(cells[c - 1], d.unit) })),
    };
  });
  if (d.highlight && !rows.some((r) => r.highlight)) {
    throw new Error(`Chart "${d.title}" highlights "${d.highlight}", which is not a row label.`);
  }
  const cells = rows.flatMap((r) => r.series.map((s) => s.cell));
  const negative = cells.find((c) => Math.min(c.value, c.min ?? c.value) < 0);
  if (negative) {
    throw new Error(`Chart "${d.title}" has a negative value (${negative.display}); charts start at zero.`);
  }
  const totals = Array.from(new Set(cells.flatMap((c) => (c.outOf === undefined ? [] : [c.outOf]))));
  if (totals.length > 1) {
    throw new Error(
      `Chart "${d.title}" mixes counts out of ${totals.join(", ")}; every "x of y" in one chart needs the same y.`,
    );
  }
  const outOf = totals[0] ?? 0;
  const top = Math.max(...cells.map((c) => c.max ?? c.value));
  const domainMax = d.max ?? (outOf || top);
  if (!(domainMax > 0)) {
    throw new Error(`Chart "${d.title}" has nothing to scale: its largest value or total is 0.`);
  }
  const over = cells.find((c) => (c.max ?? c.value) > domainMax);
  if (over) {
    const limit = d.max !== undefined ? `max=${d.max}` : `its total of ${domainMax}`;
    throw new Error(`Chart "${d.title}" shows ${over.display}, which runs past ${limit}.`);
  }
  return {
    id,
    kind: d.chart,
    title: d.title,
    rows,
    domainMax,
    seriesNames: d.cols.length > 1 ? d.cols.map((c) => header[c - 1] ?? `Column ${c}`) : [],
  };
}

export function rehypeCharts() {
  return (tree: Root) => {
    // The article's words, minus the directive lines themselves.
    const articleText = tree.children
      .filter((c) => {
        const line = paragraphText(c);
        return !(line && /^\{\s*chart\s*=/.test(line));
      })
      .map((c) => spacedText(c))
      .join(" ");
    let count = 0;
    for (let i = 0; i < tree.children.length; i++) {
      const table = tree.children[i];
      if (!isEl(table, "table")) continue;
      const directives: { d: Directive; index: number }[] = [];
      let at = i;
      for (;;) {
        const next = nextSibling(tree, at);
        const line = next && paragraphText(next.node);
        const d = line ? parseDirective(line) : null;
        if (!next || !d) break;
        directives.push({ d, index: next.index });
        at = next.index;
      }
      if (!directives.length) continue;

      const figures: RootContent[] = directives.map(({ d }) => {
        count += 1;
        const id = `chart-${count}`;
        const spec = buildSpec(table, d, id);
        assertLiterals(
          spec.rows.flatMap((r) => r.series.flatMap((s) => literalsOf(s.cell))),
          articleText,
          d.title,
        );
        const caption: ElementContent[] = [
          el("span", { className: ["fig-num"] }),
          el("span", { className: ["fig-title"] }, [text(d.caption ? `${d.title}.` : d.title)]),
        ];
        if (d.caption) caption.push(text(" "), text(d.caption));
        return el(
          "figure",
          {
            className: ["chart", "fig-wide"],
            dataFigure: "chart",
            dataTitle: d.title,
          },
          [
            el("div", { className: ["chart-art"] }, [
              renderChart(spec, "wide"),
              renderChart(spec, "body"),
              renderChart(spec, "narrow"),
            ]),
            el("figcaption", {}, caption),
          ],
        );
      });

      addClass(table, "chart-source");
      const details = el("details", { className: ["chart-data"] }, [
        el("summary", {}, [text("Data")]),
        table,
      ]);
      // Replace the table and its directive lines with charts + data.
      tree.children.splice(i, directives[directives.length - 1].index - i + 1, ...figures, details);
      i += figures.length;
    }
  };
}
