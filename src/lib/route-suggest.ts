// "Did you mean" for the 404 page. Scores a requested path against the
// site's real routes and content slugs and returns the closest few.
// Pure and dependency free so it runs the same in the page and in tests.

export type RouteCandidate = {
  href: string;
  title: string;
  /** Short label for the row meta, e.g. "Case study" or "Writing". */
  kind: string;
};

export type RouteSuggestion = RouteCandidate & { score: number };

/** Below this a match is noise, so the page falls back to the main destinations. */
export const SUGGEST_THRESHOLD = 0.5;

// Old or guessed section names people type, mapped to where the content lives.
const SECTION_ALIASES: Record<string, string> = {
  blog: "writing",
  posts: "writing",
  post: "writing",
  articles: "writing",
  notes: "writing",
  projects: "work",
  project: "work",
  portfolio: "work",
  "case-studies": "work",
  papers: "research",
  publications: "research",
};

const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function segments(path: string): string[] {
  let p = path;
  try {
    p = decodeURIComponent(path);
  } catch {
    // A malformed escape is still worth matching on as typed.
  }
  p = p.split(/[?#]/)[0];
  return p.split("/").map(clean).filter(Boolean);
}

/** Optimal string alignment distance: Levenshtein plus adjacent swaps. */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => {
    const row = new Array<number>(b.length + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

function similarity(a: string, b: string): number {
  const len = Math.max(a.length, b.length);
  return len ? 1 - editDistance(a, b) / len : 1;
}

// Word overlap where each word may carry a typo. Catches reordered or
// partial slugs that whole-string distance scores too low.
function tokenScore(q: string, s: string): number {
  const qt = q.split("-").filter(Boolean);
  const st = s.split("-").filter(Boolean);
  if (!qt.length || !st.length) return 0;
  let matched = 0;
  for (const t of qt) {
    let best = 0;
    for (const u of st) best = Math.max(best, similarity(t, u));
    if (best >= 0.75) matched += best;
  }
  return (2 * matched) / (qt.length + st.length);
}

function slugScore(q: string, s: string): number {
  let score = Math.max(similarity(q, s), tokenScore(q, s));
  // "/work/reel" should still find "reelkit".
  if (q.length >= 4 && (s.startsWith(q) || s.includes(`-${q}`))) {
    score = Math.max(score, 0.75);
  }
  return score;
}

/**
 * Ranks candidates for a requested path. The last segment carries most of
 * the weight; a matching section (after aliases) adds a little, so
 * /writing/x prefers posts over case studies on a tie. Scores run 0 to 1.
 */
export function suggestRoutes(
  path: string,
  candidates: RouteCandidate[],
  limit = 3,
): RouteSuggestion[] {
  const segs = segments(path);
  if (!segs.length) return [];
  const section = SECTION_ALIASES[segs[0]] ?? segs[0];
  const leaf = segs[segs.length - 1];

  const scored = candidates.map((c) => {
    const cs = segments(c.href);
    const cSection = cs[0] ?? "";
    const cLeaf = cs[cs.length - 1] ?? "";
    let score = slugScore(leaf, cLeaf);
    // A bare section typo ("/wrting") is a section match in itself.
    if (segs.length === 1 && cs.length === 1) {
      score = Math.max(score, similarity(SECTION_ALIASES[leaf] ?? leaf, cLeaf));
    }
    // With a section in the path, the slug counts for 90% and landing in
    // the same section for the rest, so only an exact match reaches 1.
    if (segs.length > 1) score = score * 0.9 + (section === cSection ? 0.1 : 0);
    return { ...c, score: Math.round(score * 100) / 100 };
  });

  return scored
    .filter((c) => c.score >= SUGGEST_THRESHOLD)
    .sort((a, b) => b.score - a.score || a.href.localeCompare(b.href))
    .slice(0, limit);
}
