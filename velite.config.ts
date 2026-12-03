import { defineConfig, defineCollection, s } from "velite";
import rehypeHighlight from "rehype-highlight";

// Build-time, Zod-validated content. No remote/runtime MDX: every post and
// case study is compiled and type-checked at build, then imported as data.
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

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
    .transform((d) => ({ ...d, permalink: `/writing/${d.slug}` })),
});

const media = s.object({
  src: s.string().regex(/^\/media\/work\/[a-z0-9-]+\/[\w.-]+\.(webp|png|jpg|avif|svg|webm|mp4)$/),
  alt: s.string().min(8).max(240),
  caption: s.string().max(240).optional(),
  // Still frame shown before a video loads, and in place of it under
  // prefers-reduced-motion.
  poster: s.string().optional(),
  // "contain" shows the whole frame (charts, portrait figures); default crops.
  fit: s.enum(["cover", "contain"]).optional(),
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
      gallery: s.array(media).default([]),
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
    .transform((d) => ({ ...d, permalink: `/work/${d.slug}` })),
});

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
  // Build-time syntax highlighting (rehype-highlight / lowlight). Runs at build
  // only — adds `hljs` token classes to the compiled HTML, themed in
  // globals.css. No client JS and CSP-safe (no runtime eval). `ignoreMissing`
  // keeps an unknown language fence from failing the build.
  markdown: {
    gfm: true,
    rehypePlugins: [[rehypeHighlight, { ignoreMissing: true, detect: false }]],
  },
  prepare: ({ posts }) => {
    const tags = new Set(posts.flatMap((p) => p.tags));
    if (tags.size > 25) {
      throw new Error(
        `Tag vocabulary is ${tags.size}; cap is 25. Consolidate tags.`,
      );
    }
  },
});

export { slugify };
