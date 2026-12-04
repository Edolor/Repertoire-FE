import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { posts } from "#content";
import { formatDate, publishedPosts } from "@/lib/content";
import { figureList, sections } from "@/lib/article-outline";
import { JsonLd } from "@/components/JsonLd";
import { ArticleBody } from "@/components/interactive/ArticleBody";
import { ArticleFrame, Eyebrow, TitleBlock } from "@/components/article/ArticleFrame";
import { Byline } from "@/components/article/Byline";
import { RailIndex } from "@/components/article/RailIndex";
import { MobileChapterBar } from "@/components/article/MobileChapterBar";
import { Colophon } from "@/components/article/Colophon";
import { graph, articleNode, breadcrumbNode } from "@/lib/seo";

// The content catalog is fully known at build time, so the param space is
// closed: any slug outside generateStaticParams serves the static not-found
// from the CDN instead of spinning up an on-demand render.
export const dynamicParams = false;

export function generateStaticParams() {
  return posts.filter((p) => !p.draft).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = posts.find((x) => x.slug === slug && !x.draft);
  if (!p) return {};
  return {
    title: p.title,
    description: p.description,
    keywords: p.tags,
    alternates: {
      canonical: p.permalink,
      types: { "application/rss+xml": "/feed.xml" },
    },
    openGraph: {
      type: "article",
      url: p.permalink,
      title: p.title,
      description: p.description,
      publishedTime: p.date,
      modifiedTime: p.updated ?? p.date,
      authors: ["Aghoghomena Akasukpe"],
      tags: p.tags,
    },
  };
}

/** "agentic-ai" -> "Agentic AI" for the eyebrow. */
const tagLabel = (t: string) =>
  t
    .split("-")
    .map((w) => (["ai", "mcp", "llm", "ml", "jwt", "api"].includes(w) ? w.toUpperCase() : w))
    .join(" ");

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = posts.find((x) => x.slug === slug && !x.draft);
  if (!p) notFound();

  const ld = graph(
    articleNode({
      title: p.title,
      description: p.description,
      path: p.permalink,
      datePublished: p.date,
      dateModified: p.updated ?? p.date,
      keywords: p.tags,
      wordCount: p.metadata.wordCount,
      section: p.tags[0],
    }),
    breadcrumbNode([
      { name: "Home", path: "/" },
      { name: "Writing", path: "/writing" },
      { name: p.title, path: p.permalink },
    ]),
  );

  const toc = sections(p.body);
  const long = toc.length >= 3;
  const figs = figureList(p.body, Infinity);
  const i = publishedPosts.findIndex((x) => x.slug === p.slug);
  const next = publishedPosts.length > 1 ? publishedPosts[(i + 1) % publishedPosts.length] : undefined;
  const year = new Date(p.date).getUTCFullYear();

  return (
    <>
      <JsonLd data={ld} />
      <ArticleFrame
        long={long}
        head={
          <TitleBlock
            eyebrow={
              <Eyebrow
                href="/writing"
                parts={["Writing", ...(p.tags[0] ? [tagLabel(p.tags[0])] : []), String(year)]}
              />
            }
            title={p.title}
            dek={p.dek}
            byline={
              <Byline
                fields={[
                  { label: "Published", value: <time dateTime={p.date}>{formatDate(p.date)}</time> },
                  ...(p.updated
                    ? [{ label: "Updated", value: <time dateTime={p.updated}>{formatDate(p.updated)}</time> }]
                    : []),
                  { label: "Read", value: `${p.metadata.readingTime} min` },
                ]}
              />
            }
          >
            {p.cover && (
              <figure className="article-cover-figure fig-wide">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.cover} alt="" decoding="async" />
              </figure>
            )}
          </TitleBlock>
        }
        bar={long ? <MobileChapterBar sections={toc} /> : undefined}
        rail={
          long ? (
            <RailIndex
              sections={toc}
              figures={figs}
              dateLabel={p.updated ? "Updated" : "Published"}
              date={formatDate(p.updated ?? p.date)}
            />
          ) : undefined
        }
        end={<Colophon next={next && { title: next.title, href: next.permalink }} />}
      >
        <ArticleBody html={p.body} className="article-prose" />
      </ArticleFrame>
    </>
  );
}
