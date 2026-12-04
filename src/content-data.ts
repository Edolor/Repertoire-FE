/**
 * Typed access to Velite's build output. We deliberately do NOT re-export
 * Velite's generated `.velite/index.js`: it uses `import ... with { type:
 * 'json' }` import attributes that TypeScript cannot parse under this
 * project's config. Importing the JSON directly with explicit types is the
 * same data, build-time validated by Velite, with zero parser risk.
 */
import postsJson from "../.velite/posts.json";
import workJson from "../.velite/work.json";

export type Post = {
  title: string;
  slug: string;
  date: string;
  updated?: string;
  tags: string[];
  description: string;
  /** The standfirst under the title: the post's own lede, else its description. */
  dek: string;
  cover?: string;
  draft: boolean;
  body: string;
  metadata: { readingTime: number; wordCount: number };
  excerpt: string;
  permalink: string;
};

export type Work = {
  title: string;
  slug: string;
  order: number;
  client: string;
  summary: string;
  tags: string[];
  outcome: string;
  locked: boolean;
  draft: boolean;
  kind: "agents" | "research" | "ml" | "product" | "3d" | "earlier";
  year: number;
  role?: string;
  stack: string[];
  featured: boolean;
  cover?: WorkMediaItem;
  intro?: WorkIntro;
  gallery: WorkMediaItem[];
  inline: Record<string, InlineMedia>;
  links: { github?: string; live?: string; paper?: string; article?: string };
  body: string;
  permalink: string;
};

export type WorkMediaItem = {
  src: string;
  alt: string;
  caption?: string;
  poster?: string;
  fit?: "cover" | "contain";
  aspect?: string;
};

export type WorkIntro = {
  title?: string;
  stats: { value: string; label: string }[];
};

export type InlineMedia = {
  items: WorkMediaItem[];
  caption?: string;
};

export const posts = postsJson as Post[];
export const work = workJson as Work[];

// Build-time drift guard. The hand-written `Post`/`Work` types above are kept
// (documented, and they avoid the import-attributes parser issue in
// `.velite/index.js`), but they must stay in lock-step with Velite's
// schema-derived types — the real source of truth. If the velite.config schema
// changes shape, one of these assignments stops compiling, turning silent
// drift into a build error.
import type { Post as VPost, Work as VWork } from "../.velite";
type Exact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
const _postDrift: Exact<Post, VPost> = true;
const _workDrift: Exact<Work, VWork> = true;
void _postDrift;
void _workDrift;
