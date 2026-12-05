import type { Metadata } from "next";
import Link from "next/link";
import { publishedPosts, allTags, formatDate } from "@/lib/content";
import { PageHeader } from "@/components/primitives/PageHeader";
import { RowArrow } from "@/components/sections/RowArrow";
import { JsonLd } from "@/components/JsonLd";
import { graph, abs, breadcrumbNode, SITE_URL } from "@/lib/seo";

const WRITING_DESCRIPTION =
  "Notes on building and measuring AI agents: frameworks, MCP, evaluation, and lessons from real builds.";

export const metadata: Metadata = {
  title: "Writing",
  description: WRITING_DESCRIPTION,
  alternates: {
    canonical: "/writing",
    types: {
      "application/rss+xml": "/feed.xml",
      "application/feed+json": "/feed.json",
    },
  },
  openGraph: {
    type: "website",
    url: "/writing",
    title: "Writing",
    description: WRITING_DESCRIPTION,
  },
};

const writingLd = graph(
  {
    "@type": "Blog",
    "@id": `${SITE_URL}/writing#blog`,
    url: abs("/writing"),
    name: "Building reliable systems",
    description: WRITING_DESCRIPTION,
    inLanguage: "en",
    author: { "@id": `${SITE_URL}/#person` },
    publisher: { "@id": `${SITE_URL}/#person` },
    isPartOf: { "@id": `${SITE_URL}/#website` },
    blogPost: publishedPosts.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      description: p.description,
      url: abs(p.permalink),
      datePublished: p.date,
      dateModified: p.updated ?? p.date,
    })),
  },
  breadcrumbNode([
    { name: "Home", path: "/" },
    { name: "Writing", path: "/writing" },
  ]),
);

export default function WritingIndex() {
  return (
    <div className="mx-auto w-full max-w-content px-gutter pb-12 pt-6 sm:pb-16 sm:pt-10">
      <JsonLd data={writingLd} />
      <PageHeader
        eyebrow="Writing"
        title="Building reliable systems"
        intro={
          <p className="font-mono text-[13px]">
            <a href="/feed.xml" className="hit link-underline text-link">
              RSS
            </a>
            <span aria-hidden className="text-text/70">{" · "}</span>
            <a href="/feed.json" className="hit link-underline text-link">
              JSON Feed
            </a>
          </p>
        }
      />

      {allTags.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {allTags.map((t) => (
            <span
              key={t}
              className="rounded-[2px] border border-divider px-2 py-1 font-mono text-[11px] leading-none text-text/70"
            >
              {t}
            </span>
          ))}
        </div>
      )}

      {/* No thumbnails on the index, so every title starts on one edge. */}
      <ul className="mt-8 divide-y divide-divider border-y border-divider sm:-mx-4">
        {publishedPosts.map((p) => (
          <li key={p.slug}>
            <Link
              href={p.permalink}
              className="row-fill flex flex-col gap-3 py-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6 sm:px-4"
            >
              <span aria-hidden className="row-fill-bg" />
              <div className="min-w-0 max-w-2xl">
                <h2 className="t-item row-fill-ink">{p.title}</h2>
                <p className="mt-1.5 max-w-[34rem] text-[15px] leading-normal text-text/90">
                  {p.description}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  {p.tags.map((t) => (
                    <span key={t} className="font-mono text-[11px] text-text/70">
                      <span aria-hidden>#</span>
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              <span className="t-label shrink-0 whitespace-nowrap sm:min-w-[10rem] sm:text-right">
                {formatDate(p.date)} · {p.metadata.readingTime} min read
              </span>
              <RowArrow />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
