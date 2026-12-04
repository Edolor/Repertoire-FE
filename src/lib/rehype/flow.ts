/**
 * A list followed by a flow directive becomes a figure: the list items as
 * points along one line, each with an optional label under it.
 *
 *   - Training data: Poisoned data
 *   - Model
 *   - One input: Perturbed input
 *
 *   {flow title="Where each family acts" caption="Read from left to right."}
 *
 * The text before the first colon names the point, the text after it is the
 * label under that point. Inline SVG with real <text>, one drawing across the
 * column and one stacked for phones; CSS picks between them, so colours come
 * from the theme and nothing runs in the browser.
 */
import type { ElementContent, Root } from "hast";
import { el, elementChildren, isEl, nextSibling, paragraphText, text, textOf, type Element } from "./hast";

export type FlowStop = { name: string; label?: string };
type Directive = { title: string; caption?: string };

const DIRECTIVE = /^\{\s*flow\b(.*)\}\s*$/;

export function parseFlowDirective(line: string): Directive | null {
  const m = DIRECTIVE.exec(line);
  if (!m) return null;
  const attr = (k: string) => new RegExp(`${k}\\s*=\\s*"([^"]*)"`).exec(m[1])?.[1];
  const title = attr("title");
  if (!title) throw new Error(`A flow directive needs a title: ${line}`);
  return { title, caption: attr("caption") };
}

export function stopsOf(list: Element): FlowStop[] {
  return elementChildren(list)
    .filter((li) => li.tagName === "li")
    .map((li) => {
      const t = textOf(li);
      const at = t.indexOf(":");
      return at < 0 ? { name: t } : { name: t.slice(0, at).trim(), label: t.slice(at + 1).trim() || undefined };
    });
}

// Flow text is 13px (.flow-svg text in globals.css), in the drawing's own
// units; 7 units is a generous average advance for one character of the
// sans face at that size. The limits below come from these and the layout.
const CHAR = 7;
const WRAP = 13;
const ACROSS_W = 704;
const MARGIN = 56;
const STACK_W = 350;
const NAME_X = 30;
const LABEL_X = 190;

/** One line, or two split at the space that keeps the longer line shortest. */
export function wrap(s: string, max = WRAP): string[] {
  if (s.length <= max || !s.includes(" ")) return [s];
  let best: string[] = [s];
  let worst = Infinity;
  for (let i = s.indexOf(" "); i > 0; i = s.indexOf(" ", i + 1)) {
    const lines = [s.slice(0, i), s.slice(i + 1)];
    const w = Math.max(...lines.map((l) => l.length));
    if (w < worst) [best, worst] = [lines, w];
  }
  return best;
}

const LINE = 16;

function lines(parts: string[], x: number, lastBaseline: number, className: string): Element {
  const first = lastBaseline - (parts.length - 1) * LINE;
  return el(
    "text",
    { className: [className], x, y: first, textAnchor: "middle" },
    parts.map((p, k) => el("tspan", { x, ...(k ? { dy: LINE } : {}) }, [text(p)])),
  );
}

function svg(id: string, variant: "across" | "stacked", w: number, h: number, d: Directive, stops: FlowStop[], body: Element[]) {
  const base = `${id}-${variant}`;
  return el(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      // Written out in full so Tailwind keeps both rules.
      className: ["flow-svg", variant === "across" ? "flow-across" : "flow-stacked"],
      viewBox: `0 0 ${w} ${h}`,
      width: w,
      height: h,
      role: "img",
      ariaLabelledBy: `${base}-title ${base}-desc`,
    },
    [
      el("title", { id: `${base}-title` }, [text(d.title)]),
      el("desc", { id: `${base}-desc` }, [
        text(stops.map((s) => (s.label ? `${s.name}: ${s.label}.` : `${s.name}.`)).join(" ")),
      ]),
      ...body,
    ],
  );
}

/** Points left to right on one line, names above, labels below. */
export function renderAcross(id: string, d: Directive, stops: FlowStop[]): Element {
  const W = ACROSS_W;
  const axis = 58;
  const step = stops.length > 1 ? (W - 2 * MARGIN) / (stops.length - 1) : 0;
  const xs = stops.map((_, i) => Math.round(MARGIN + i * step));
  const body: Element[] = [
    el("line", { className: ["f-line"], x1: xs[0], x2: xs[xs.length - 1], y1: axis, y2: axis }),
  ];
  stops.forEach((s, i) => {
    const x = xs[i];
    body.push(lines(wrap(s.name), x, axis - 20, "f-name"));
    if (s.label) {
      body.push(el("line", { className: ["f-tick"], x1: x, x2: x, y1: axis + 6, y2: axis + 20 }));
      const parts = wrap(s.label);
      const top = axis + 38;
      body.push(lines(parts, x, top + (parts.length - 1) * LINE, "f-label"));
    }
    body.push(el("circle", { className: ["f-node"], cx: x, cy: axis, r: 4 }));
  });
  return svg(id, "across", W, axis + 38 + LINE + 12, d, stops, body);
}

/** The same points down the left edge for phones, labels beside them. */
export function renderStacked(id: string, d: Directive, stops: FlowStop[]): Element {
  const W = STACK_W;
  const top = 20;
  const pitch = 52;
  const ys = stops.map((_, i) => top + i * pitch);
  const body: Element[] = [
    el("line", { className: ["f-line"], x1: 12, x2: 12, y1: ys[0], y2: ys[ys.length - 1] }),
  ];
  stops.forEach((s, i) => {
    const y = ys[i];
    body.push(el("text", { className: ["f-name"], x: NAME_X, y, dy: "0.35em" }, [text(s.name)]));
    if (s.label) body.push(el("text", { className: ["f-label"], x: LABEL_X, y, dy: "0.35em" }, [text(s.label)]));
    body.push(el("circle", { className: ["f-node"], cx: 12, cy: y, r: 4 }));
  });
  return svg(id, "stacked", W, ys[ys.length - 1] + top, d, stops, body);
}

/**
 * Throws when the text would run into its neighbour: past the name column or
 * the drawing's edge when stacked, or into the next point across.
 */
export function assertFits(d: Directive, stops: FlowStop[]) {
  const span = ACROSS_W - 2 * MARGIN;
  const most = Math.floor(span / (WRAP * CHAR)) + 1;
  if (stops.length > most) {
    throw new Error(
      `Flow "${d.title}" has ${stops.length} points; the across drawing fits at most ${most} ` +
        `(${span} units of line, ${WRAP}-character lines at ${CHAR} units a character).`,
    );
  }
  const nameMax = Math.floor((LABEL_X - NAME_X) / CHAR);
  const labelMax = Math.floor((STACK_W - LABEL_X) / CHAR);
  // Across, a line is centred on its point: it must clear the next point's
  // text and the drawing's edge.
  const step = span / (stops.length - 1);
  const lineMax = Math.floor(Math.min(step, 2 * MARGIN) / CHAR);
  for (const s of stops) {
    if (s.name.length > nameMax) {
      throw new Error(
        `Flow "${d.title}": the name "${s.name}" is ${s.name.length} characters; the stacked drawing fits ${nameMax}.`,
      );
    }
    if (s.label && s.label.length > labelMax) {
      throw new Error(
        `Flow "${d.title}": the label "${s.label}" is ${s.label.length} characters; the stacked drawing fits ${labelMax}.`,
      );
    }
    const long = [...wrap(s.name), ...(s.label ? wrap(s.label) : [])].find((l) => l.length > lineMax);
    if (long) {
      throw new Error(
        `Flow "${d.title}": the line "${long}" is ${long.length} characters; with ${stops.length} points across, a line fits ${lineMax}.`,
      );
    }
  }
}

export function rehypeFlow() {
  return (tree: Root) => {
    let count = 0;
    for (let i = 0; i < tree.children.length; i++) {
      const list = tree.children[i];
      if (!isEl(list, "ul", "ol")) continue;
      const next = nextSibling(tree, i);
      const line = next && paragraphText(next.node);
      const d = line ? parseFlowDirective(line) : null;
      if (!next || !d) continue;
      const stops = stopsOf(list);
      if (stops.length < 2) throw new Error(`Flow "${d.title}" needs at least two points.`);
      assertFits(d, stops);
      count += 1;
      const id = `flow-${count}`;
      const caption: ElementContent[] = [el("b", {}, [text(d.caption ? `${d.title}.` : d.title)])];
      if (d.caption) caption.push(text(` ${d.caption}`));
      const figure = el("figure", { className: ["flow"] }, [
        el("div", { className: ["flow-art"] }, [renderAcross(id, d, stops), renderStacked(id, d, stops)]),
        el("figcaption", {}, caption),
      ]);
      tree.children.splice(i, next.index - i + 1, figure);
    }
  };
}
