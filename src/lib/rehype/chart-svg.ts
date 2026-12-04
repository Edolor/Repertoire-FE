/**
 * Inline SVG for article charts: real <text>, a <title> and a <desc>, 1px
 * strokes, a divider line at zero and nothing else for an axis. Colours and
 * type come from CSS classes (globals.css), so dark mode and the KoHo face
 * apply. Each chart is drawn once per layout width, and CSS shows the one that
 * matches the column, so labels stay 13px from phone to desktop.
 */
import { el, text, type Element } from "./hast";
import type { Cell, ChartKind } from "./chart-data";

export type Series = { name: string; cell: Cell };
export type Row = { label: string; series: Series[]; highlight: boolean };

export type ChartSpec = {
  id: string;
  kind: ChartKind;
  title: string;
  rows: Row[];
  /** Upper end of the scale; the lower end is always zero. */
  domainMax: number;
  /** Names of the value columns, when there is more than one. */
  seriesNames: string[];
};

export const WIDTHS = { wide: 896, body: 704, narrow: 350 } as const;
export type Variant = keyof typeof WIDTHS;
// Spelled out so Tailwind's content scan keeps the CSS for each.
const VARIANT_CLASS: Record<Variant, string> = { wide: "chart-wide", body: "chart-body", narrow: "chart-narrow" };

const PITCH = 32;
const NARROW_PITCH = 46;
const GROUP_PITCH = 26;
const PAD = 10;
const MARK = 12;
const n = (v: number) => Math.round(v * 10) / 10;

export function describe(spec: ChartSpec): string {
  return spec.rows
    .map((r) =>
      r.series
        .map(({ name, cell }) => {
          const who = spec.seriesNames.length > 1 ? `${r.label}, ${name}` : r.label;
          const range = cell.minLiteral ? ` (range ${cell.minLiteral} to ${cell.maxLiteral})` : "";
          return `${who}: ${cell.display}${range}.`;
        })
        .join(" "),
    )
    .join(" ");
}

export function renderChart(spec: ChartSpec, variant: Variant): Element {
  if (!(spec.domainMax > 0)) throw new Error(`Chart "${spec.title}" has no scale: domainMax is ${spec.domainMax}.`);
  const W = WIDTHS[variant];
  const narrow = variant === "narrow";
  const labelW = narrow ? 0 : variant === "wide" ? 200 : 168;
  const valueW = narrow ? 84 : 112;
  const x0 = narrow ? 1 : labelW;
  const x1 = W - valueW;
  const x = (v: number) => n(x0 + (Math.max(0, v) / spec.domainMax) * (x1 - x0));
  const grouped = spec.seriesNames.length > 1;

  const marks: Element[] = [];
  let y = PAD;

  for (const row of spec.rows) {
    if (grouped) {
      marks.push(
        el("text", { className: ["c-group"], x: 0, y: n(y + GROUP_PITCH / 2), dy: "0.35em" }, [text(row.label)]),
      );
      y += GROUP_PITCH;
    }
    for (const { name, cell } of row.series) {
      const label = grouped ? name : row.label;
      const pitch = narrow ? NARROW_PITCH : PITCH;
      // Narrow: label on its own line, mark under it.
      const labelY = narrow ? y + 9 : y + pitch / 2;
      const mid = narrow ? y + pitch - 13 : y + pitch / 2;
      const parts: Element[] = [
        // Narrow layout: the zero line would run through the labels above
        // each mark, so each row gets its own short zero tick instead.
        ...(narrow
          ? [el("line", { className: ["c-zero"], x1: x0, x2: x0, y1: n(mid - 9), y2: n(mid + 9) })]
          : []),
        el("text", { className: ["c-label"], x: grouped && !narrow ? 12 : 0, y: n(labelY), dy: "0.35em" }, [
          text(label),
        ]),
      ];
      let end: number;
      if (spec.kind === "bar") {
        end = x(cell.value);
        parts.push(
          el("rect", {
            className: ["c-bar", "c-mark"],
            x: x0,
            y: n(mid - MARK / 2),
            width: n(Math.max(1, end - x0)),
            height: MARK,
          }),
        );
      } else {
        const lo = x(cell.min ?? cell.value);
        end = x(cell.max ?? cell.value);
        parts.push(
          el("line", { className: ["c-whisker", "c-mark"], x1: lo, x2: end, y1: n(mid), y2: n(mid) }),
          el("line", { className: ["c-cap"], x1: lo, x2: lo, y1: n(mid - 5), y2: n(mid + 5) }),
          el("line", { className: ["c-cap"], x1: end, x2: end, y1: n(mid - 5), y2: n(mid + 5) }),
          el("circle", { className: ["c-dot"], cx: x(cell.value), cy: n(mid), r: 4.5 }),
        );
      }
      parts.push(
        el("text", { className: ["c-value"], x: n(end + 8), y: n(mid), dy: "0.35em" }, [text(cell.display)]),
      );
      marks.push(el("g", { className: ["c-row", ...(row.highlight ? ["is-hl"] : [])] }, parts));
      y += pitch;
    }
  }
  const plotBottom = n(y + PAD);
  const H = plotBottom + 18;
  const base = `${spec.id}-${variant}`;

  return el(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      className: ["chart-svg", VARIANT_CLASS[variant]],
      viewBox: `0 0 ${W} ${H}`,
      width: W,
      height: H,
      role: "img",
      ariaLabelledBy: `${base}-title ${base}-desc`,
    },
    [
      el("title", { id: `${base}-title` }, [text(spec.title)]),
      el("desc", { id: `${base}-desc` }, [text(describe(spec))]),
      // The only axis mark: where zero is, so a reader knows bars start there.
      ...(narrow ? [] : [el("line", { className: ["c-zero"], x1: x0, x2: x0, y1: 0, y2: plotBottom })]),
      el("text", { className: ["c-axis"], x: x0, y: H - 3, textAnchor: narrow ? "start" : "middle" }, [text("0")]),
      ...marks,
    ],
  );
}
