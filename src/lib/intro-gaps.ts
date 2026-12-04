/**
 * The build-time check behind a flagship cover card (velite.config.ts).
 */
import { plainText } from "./article-outline";

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/**
 * A cover card may only show figures the page itself states. Each number in
 * a stat must appear, as written (or spelled out, for 0 to 12), in what the
 * case-study page shows: the body, the outcome (its dek), the role or the
 * stack. The summary only reaches cards and metadata, so it does not count.
 */
export function introGaps(w: {
  intro?: { stats: { value: string }[] };
  body: string;
  outcome: string;
  summary?: string;
  role?: string;
  stack: string[];
}): string[] {
  if (!w.intro) return [];
  const said = ` ${[plainText(w.body), w.outcome, w.role ?? "", ...w.stack].join(" ")} `.toLowerCase();
  const stated = (n: string) => {
    const esc = n.replace(/[.]/g, "\\.");
    if (new RegExp(`(^|[^\\d.,])${esc}(?![\\d]|[.,]\\d)`).test(said)) return true;
    const word = NUMBER_WORDS[Number(n)];
    return Boolean(word) && new RegExp(`\\b${word}\\b`).test(said);
  };
  const unstated = w.intro.stats
    .map((s) => s.value)
    .filter((value) => (value.match(/\d+(?:[.,]\d+)*/g) ?? []).some((n) => !stated(n)));
  return Array.from(new Set(unstated));
}
