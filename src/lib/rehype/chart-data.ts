/**
 * Reading numbers out of article table cells for charts. Kept separate from
 * the SVG so the parser can be tested on the exact cell formats the posts use:
 *
 *   "$0.0477 ($0.0349 to $0.0725)"   value with a run-to-run range
 *   "7.1 s (6.9 to 7.8)"             same, unit outside the number
 *   "46 of 55"  "982/1110 (88.5%)"   counts, with or without a share
 *   "84.8%"  "18,012"  "183"         plain values
 */

export type ChartKind = "bar" | "range";

export type Directive = {
  chart: ChartKind;
  /** 1-based column holding the row labels. */
  label: number;
  /** 1-based value columns. Several make a grouped bar chart. */
  cols: number[];
  /** 1-based body rows to keep, in order. Default: all. */
  rows?: number[];
  unit?: string;
  title: string;
  caption?: string;
  highlight?: string;
  max?: number;
};

export type Cell = {
  value: number;
  min?: number;
  max?: number;
  minLiteral?: string;
  maxLiteral?: string;
  /** "46 of 55": the 55. */
  outOf?: number;
  /** The words shown at the end of the mark, e.g. "46 of 55" or "$0.0477". */
  display: string;
};

// A minus counts as a sign only where it does not join two words or numbers
// ("-3", "−0.2", not the "-" in "GPT-4" or "2024-25").
const NUM = /((?<![\w.])[-\u2212])?(\$)?(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(%)?/g;

const toNumber = (s: string) => Number(s.replace(/[$,%]/g, "").replace("\u2212", "-"));

type Found = { literal: string; value: number; pct: boolean; index: number; end: number };

function numbers(s: string): Found[] {
  const out: Found[] = [];
  for (const m of Array.from(s.matchAll(NUM))) {
    const literal = m[0];
    out.push({
      literal,
      value: toNumber(literal),
      pct: Boolean(m[5]),
      index: m.index ?? 0,
      end: (m.index ?? 0) + literal.length,
    });
  }
  return out;
}

/** Puts the directive's unit on a bare number, unless the cell already has it. */
export function withUnit(literal: string, unit?: string): string {
  if (!unit) return literal;
  if (unit === "$") return literal.startsWith("$") ? literal : `$${literal}`;
  if (unit === "%") return literal.endsWith("%") ? literal : `${literal}%`;
  return `${literal} ${unit.trim()}`;
}

export function parseCell(raw: string, unit?: string): Cell {
  const s = raw.replace(/ /g, " ").replace(/\s+/g, " ").trim();
  const found = numbers(s);
  if (!found.length) throw new Error(`Chart cell has no number: "${raw}"`);

  // "A (B to C)": a value and its range.
  const range = /\(([^()]*?) to ([^()]*?)\)/.exec(s);
  if (range) {
    const lo = numbers(range[1]);
    const hi = numbers(range[2]);
    const main = found.find((f) => f.index < (range.index ?? 0));
    if (lo.length === 1 && hi.length === 1 && main) {
      return {
        value: main.value,
        min: lo[0].value,
        max: hi[0].value,
        minLiteral: lo[0].literal,
        maxLiteral: hi[0].literal,
        display: withUnit(main.literal, unit),
      };
    }
  }

  // A count with a share given as a percentage: chart the share.
  const pct = found.find((f) => f.pct);
  const fraction = /(\d[\d,]*)\s*(?:of|\/)\s*(\d[\d,]*)/.exec(s);
  if (fraction && pct) {
    return { value: pct.value, display: pct.literal };
  }
  if (fraction) {
    return {
      value: toNumber(fraction[1]),
      outOf: toNumber(fraction[2]),
      display: fraction[0],
    };
  }
  const first = found[0];
  return { value: first.value, display: withUnit(first.literal, unit) };
}

/** Every string a chart shows or describes, for the literal check. */
export function literalsOf(cell: Cell): string[] {
  return [cell.display, cell.minLiteral, cell.maxLiteral].filter((s): s is string => Boolean(s));
}

/**
 * Whether `literal` is written in `text` as a number of its own: "7" is not
 * stated by "17" or "7.5", nor "1.2" by "11.25" or "18" by "18,012". A full
 * stop after it ("took 7.") still counts.
 */
export function states(text: string, literal: string): boolean {
  const esc = literal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const before = /^\d/.test(literal) ? String.raw`(?<![\d.]|\d,)` : "";
  const after = /\d$/.test(literal) ? String.raw`(?!\d|[.,]\d)` : "";
  return new RegExp(before + esc + after).test(text);
}

/** Throws unless each value appears, as written, in the article text. */
export function assertLiterals(values: string[], articleText: string, where: string) {
  const hay = articleText.replace(/ /g, " ").replace(/\s+/g, " ");
  const missing = values.filter((v) => !states(hay, v));
  if (missing.length) {
    throw new Error(
      `Chart "${where}" shows ${missing.map((m) => `"${m}"`).join(", ")}, which the article never states. Chart values must be copied from the text.`,
    );
  }
}

const DIRECTIVE = /^\{\s*chart\s*=\s*(\w+)([^}]*)\}$/;
const ATTR = /(\w+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+))/g;

const list = (s: string) =>
  s.split(",").flatMap((part) => {
    const [a, b] = part.split("-").map((n) => Number(n.trim()));
    if (!Number.isInteger(a) || a < 1) throw new Error(`Bad chart column or row list: "${s}"`);
    if (b === undefined) return [a];
    if (!Number.isInteger(b) || b < a) throw new Error(`Bad chart range: "${s}"`);
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  });

/** Parses `{chart=range label=1 col=2 unit="$" title="..."}`, or null. */
export function parseDirective(line: string): Directive | null {
  const m = DIRECTIVE.exec(line.trim());
  if (!m) return null;
  const kind = m[1];
  if (kind !== "bar" && kind !== "range") throw new Error(`Unknown chart kind "${kind}"; use bar or range.`);
  const attrs: Record<string, string> = {};
  for (const a of Array.from(m[2].matchAll(ATTR))) attrs[a[1]] = a[2] ?? a[3] ?? a[4];
  const known = ["label", "col", "rows", "unit", "title", "caption", "highlight", "max"];
  const unknown = Object.keys(attrs).filter((k) => !known.includes(k));
  if (unknown.length) throw new Error(`Unknown chart option(s): ${unknown.join(", ")}`);
  if (!attrs.title) throw new Error(`A chart needs a title: ${line}`);
  if (!attrs.col) throw new Error(`A chart needs col=: ${line}`);
  const max = attrs.max === undefined ? undefined : Number(attrs.max);
  if (max !== undefined && !(max > 0)) throw new Error(`Bad chart max: ${attrs.max}`);
  return {
    chart: kind,
    label: attrs.label ? list(attrs.label)[0] : 1,
    cols: list(attrs.col),
    rows: attrs.rows ? list(attrs.rows) : undefined,
    unit: attrs.unit,
    title: attrs.title,
    caption: attrs.caption,
    highlight: attrs.highlight,
    max,
  };
}
