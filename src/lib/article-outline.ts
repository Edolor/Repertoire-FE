/**
 * Reads the compiled article HTML (built by src/lib/rehype) for the parts the
 * page frame needs: the H2 index, the figures list and the dek. The markup is
 * our own and regular, so a few patterns are enough. Kept free of imports:
 * velite.config.ts uses it at build time too.
 */

export type Section = { id: string; title: string };
export type FigureRef = { id: string; label: string; title: string; kind: "figure" | "chart" | "table" };

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

// An opening tag's attributes. hast-util-to-html leaves ">" raw inside a
// quoted value ("Cost > accuracy"), so a quoted run is taken whole.
const ATTRS = String.raw`((?:[^>"']|"[^"]*"|'[^']*')*)`;
const TAG = new RegExp(String.raw`<\/?[a-zA-Z]${ATTRS}>`, "g");

/** Text of an HTML fragment, tags dropped, whitespace collapsed. */
export const plainText = (html: string) =>
  decode(html.replace(TAG, " ")).replace(/\s+/g, " ").trim();

const H2 = new RegExp(String.raw`<h2\b${ATTRS}>([\s\S]*?)<\/h2>`, "g");
const FIGURE = new RegExp(String.raw`<figure\b${ATTRS}>`, "g");

function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of Array.from(tag.matchAll(/([\w-]+)="([^"]*)"/g))) out[m[1]] = decode(m[2]);
  return out;
}

/** The article's H2s, in order. */
export function sections(html: string): Section[] {
  return Array.from(html.matchAll(H2))
    .map((m) => ({ id: attrs(m[1]).id ?? "", title: plainText(m[2]) }))
    .filter((s) => s.id);
}

const PRIORITY = { chart: 0, figure: 1, table: 2 } as const;

/**
 * Numbered figures, tables and charts. With more than `max`, charts are kept
 * first, then figures, then tables; the list stays in reading order.
 */
export function figureList(html: string, max = 6): FigureRef[] {
  const all = Array.from(html.matchAll(FIGURE))
    .map((m, order) => ({ a: attrs(m[1]), order }))
    .filter(({ a }) => a.id && a["data-label"] && a["data-figure"])
    .map(({ a, order }) => ({
      order,
      ref: {
        id: a.id,
        label: a["data-label"],
        title: a["data-title"] ?? "",
        kind: a["data-figure"] as FigureRef["kind"],
      },
    }));
  return all
    .sort((x, y) => PRIORITY[x.ref.kind] - PRIORITY[y.ref.kind] || x.order - y.order)
    .slice(0, max)
    .sort((x, y) => x.order - y.order)
    .map((x) => x.ref);
}

/**
 * A post that opens with a paragraph set wholly in emphasis has written its
 * own dek: lift it out of the body so the title block can show it upright.
 */
export function splitDek(html: string): { dek?: string; body: string } {
  const m = /^\s*<p><em>([\s\S]*?)<\/em><\/p>\s*/.exec(html);
  if (!m || /<\/?em>/.test(m[1])) return { body: html };
  return { dek: plainText(m[1]), body: html.slice(m[0].length) };
}
