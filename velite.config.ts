import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, defineCollection, s } from "velite";
import rehypeHighlight from "rehype-highlight";
import { markerKeys } from "./src/lib/inline-media";
import { wrapTables } from "./src/lib/tables";
import { plainText, splitDek } from "./src/lib/article-outline";
import { feedHtml } from "./src/lib/feed-html";
import {
  rehypeCallouts,
  rehypeCharts,
  rehypeCodeFigures,
  rehypeInlineCode,
  rehypeFigures,
  rehypeFlow,
  rehypeHeadings,
  rehypeMarginNotes,
  rehypeStrayDirectives,
  rehypeTables,
  rehypeTakeaways,
} from "./src/lib/rehype";

// Build-time, Zod-validated content. No remote/runtime MDX: every post and
// case study is compiled and type-checked at build, then imported as data.
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

// Each post's body as written, before its dek is lifted out, for the feed:
// a feed reader has no title block to show the dek in.
const feedSource = new Map<string, string>();

const posts = defineCollection({
  name: "Post",
  pattern: "posts/**/*.mdx",
  schema: s
    .object({
      title: s.string().max(100),
      slug: s.slug("posts"),
      date: s.isodate(),
      updated: s.isodate().optional(),
      // Disciplined tag vocabulary, capped (see velite build assertion).
      tags: s.array(s.string()).default([]),
      description: s.string().max(200),
      // Same-origin thumbnail/lead image (CSP: img-src 'self'). Photo for
      // cloned posts, generated brand SVG for the originals.
      cover: s.string().optional(),
      draft: s.boolean().default(false),
      // markdown -> precompiled HTML string. Deliberately NOT s.mdx():
      // velite's MDX runtime executes code via new Function(), which the
      // production CSP (no 'unsafe-eval') forbids. HTML is render-safe.
      body: s.markdown(),
      metadata: s.metadata(), // reading time + word count
      excerpt: s.excerpt(),
    })
    .transform((d) => {
      feedSource.set(d.slug, wrapTables(d.body));
      const { dek, body } = splitDek(d.body);
      return { ...d, dek: dek ?? d.description, body: wrapTables(body), permalink: `/writing/${d.slug}` };
    }),
});

// A case-study file: an image or a muted loop under public/media/work/<slug>/,
// or a live page under public/live/<slug>/ that runs in a sandboxed iframe.
const MEDIA_FILE =
  /^\/media\/work\/[a-z0-9-]+\/[\w.-]+\.(webp|png|jpg|avif|svg|webm|mp4)$/;
const LIVE_PAGE = /^\/live\/[a-z0-9-]+\/(?:[\w.-]+\/)*[\w.-]+\.html$/;

const media = s
  .object({
    src: s
      .string()
      .refine((v) => MEDIA_FILE.test(v) || LIVE_PAGE.test(v), {
        message: "src must be a file in /media/work/<slug>/ or a page in /live/<slug>/",
      }),
    alt: s.string().min(8).max(240),
    caption: s.string().max(240).optional(),
    // Still frame shown before a video or live page loads, and in place of it
    // under prefers-reduced-motion. Required for live pages.
    poster: s.string().regex(MEDIA_FILE).optional(),
    // "contain" shows the whole frame (charts, portrait figures); default crops.
    fit: s.enum(["cover", "contain"]).optional(),
    // Frame shape as "w/h", e.g. "16/10". Live pages need one, since an
    // iframe has no size of its own.
    aspect: s.string().regex(/^\d+\/\d+$/).optional(),
  })
  .refine((m) => !LIVE_PAGE.test(m.src) || (m.poster && m.aspect), {
    message: "a live page needs a poster and an aspect",
  });

// Media placed in the middle of a case study. The body marks the spot with a
// paragraph of its own: [[media:key]]. One item renders as a figure, several
// as a slow carousel with a caption per step.
const inlineMedia = s.object({
  items: s.array(media).min(1),
  caption: s.string().max(240).optional(),
});

// Numbers a flagship cover opens on before its clip plays. Lives on the
// work entry, not on each media item, since it describes the project.
const intro = s.object({
  title: s.string().max(80).optional(),
  stats: s
    .array(
      s.object({
        value: s.string().max(14),
        label: s.string().max(48),
      }),
    )
    .min(2)
    .max(4),
});

const work = defineCollection({
  name: "Work",
  pattern: "work/**/*.mdx",
  schema: s
    .object({
      title: s.string().max(120),
      slug: s.slug("work"),
      order: s.number().default(0),
      // Anonymized client category, never a real employer name.
      client: s.string(),
      summary: s.string().max(240),
      tags: s.array(s.string()).default([]),
      outcome: s.string(),
      locked: s.boolean().default(false),
      draft: s.boolean().default(false),
      // Filter facet on /work. One per project; tags carry the detail.
      kind: s.enum(["agents", "research", "ml", "product", "3d", "earlier"]),
      year: s.number().int().min(2018).max(2030),
      role: s.string().max(80).optional(),
      stack: s.array(s.string()).default([]),
      // Flagships get the large card with cover media on /work and home.
      featured: s.boolean().default(false),
      // Same-origin only (CSP img-src/media-src 'self'): files live under
      // public/media/work/<slug>/. A .webm/.mp4 src renders as a muted loop.
      cover: media.optional(),
      // Shown over the cover first, then opened into it. Needs a cover.
      intro: intro.optional(),
      gallery: s.array(media).default([]),
      inline: s.record(s.string().regex(/^[a-z0-9-]+$/), inlineMedia).default({}),
      links: s
        .object({
          github: s.string().url().optional(),
          live: s.string().url().optional(),
          paper: s.string().url().optional(),
          article: s.string().optional(),
        })
        .default({}),
      body: s.markdown(),
    })
    .transform((d) => ({ ...d, body: wrapTables(d.body), permalink: `/work/${d.slug}` })),
});

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/**
 * A cover card may only show figures the page itself states. Each number in
 * a stat must appear, as written (or spelled out, for 0 to 12), in the body,
 * outcome, summary, role or stack.
 */
function introGaps(w: {
  intro?: { stats: { value: string }[] };
  body: string;
  outcome: string;
  summary: string;
  role?: string;
  stack: string[];
}): string[] {
  if (!w.intro) return [];
  const said = ` ${[plainText(w.body), w.outcome, w.summary, w.role ?? "", ...w.stack].join(" ")} `.toLowerCase();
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

export default defineConfig({
  root: "src/content",
  output: {
    data: ".velite",
    assets: "public/static",
    base: "/static/",
    name: "[name]-[hash:6].[ext]",
    clean: true,
  },
  collections: { posts, work },
  // A chart that shows a number the article never states, or a broken
  // directive, must stop the build rather than drop the post. The CLI's own
  // --strict default overrides this, so `npm run content` passes the flag.
  strict: true,
  // Article markup is built here, once, as plain HTML (src/lib/rehype). Order
  // matters: charts and table captions read the table as written, before
  // highlighting; code figures wrap <pre> after rehype-highlight has added its
  // `hljs` token classes (themed in globals.css, no client JS, CSP-safe);
  // heading ids come last. `ignoreMissing` keeps an unknown fence language
  // from failing the build.
  markdown: {
    gfm: true,
    rehypePlugins: [
      rehypeTakeaways,
      rehypeCallouts,
      rehypeMarginNotes,
      rehypeCharts,
      rehypeTables,
      rehypeFlow,
      rehypeStrayDirectives,
      rehypeFigures,
      [rehypeHighlight, { ignoreMissing: true, detect: false }],
      rehypeCodeFigures,
      rehypeInlineCode,
      rehypeHeadings,
    ],
  },
  // Feed readers get each post's HTML cleaned here, once, into a file of its
  // own: the feed route only reads it, and the client bundle never carries it.
  complete: ({ posts }) => {
    const out = Object.fromEntries(posts.map((p) => [p.slug, feedHtml(feedSource.get(p.slug) ?? p.body)]));
    writeFileSync(join(process.cwd(), ".velite", "feed-html.json"), JSON.stringify(out));
  },
  prepare: ({ posts, work }) => {
    // Every [[media:key]] marker needs an entry, and every entry a marker.
    for (const w of work) {
      if (w.intro && !w.cover) {
        throw new Error(`${w.slug}: an intro opens into the cover, so it needs one`);
      }
      const gaps = introGaps(w);
      if (gaps.length) {
        throw new Error(
          `${w.slug}: the cover card states ${gaps.map((g) => `"${g}"`).join(", ")}, which the page never does`,
        );
      }
      const used = markerKeys(w.body);
      const declared = Object.keys(w.inline);
      const missing = used.filter((k) => !declared.includes(k));
      const unused = declared.filter((k) => !used.includes(k));
      if (missing.length || unused.length) {
        throw new Error(
          `${w.slug}: inline media mismatch (no entry for: ${missing.join(", ") || "none"}; no marker for: ${unused.join(", ") || "none"})`,
        );
      }
    }
    const tags = new Set(posts.flatMap((p) => p.tags));
    if (tags.size > 25) {
      throw new Error(
        `Tag vocabulary is ${tags.size}; cap is 25. Consolidate tags.`,
      );
    }
  },
});

export { slugify };
