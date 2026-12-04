import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { work } from "#content";
import { Badge } from "@/components/ui/Badge";
import { WorkMedia } from "@/components/work/WorkMedia";
import { CoverIntro } from "@/components/work/CoverIntro";
import { GalleryViewer } from "@/components/work/GalleryViewer";
import { InlineMedia } from "@/components/work/InlineMedia";
import { splitAtMarkers } from "@/lib/inline-media";
import { KIND_LABEL } from "@/components/work/WorkGrid";
import { JsonLd } from "@/components/JsonLd";
import { graph, articleNode, breadcrumbNode } from "@/lib/seo";

// The content catalog is fully known at build time, so the param space is
// closed: any slug outside generateStaticParams serves the static not-found
// from the CDN instead of spinning up an on-demand render.
export const dynamicParams = false;

const COVER_FRAME = "overflow-hidden border-y border-divider bg-bg sm:border";

export function generateStaticParams() {
  return work.filter((w) => !w.draft).map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const w = work.find((x) => x.slug === slug && !x.draft);
  if (!w) return {};
  return {
    title: w.title,
    description: w.summary,
    keywords: w.tags,
    alternates: { canonical: w.permalink },
    openGraph: {
      title: w.title,
      description: w.summary,
      type: "article",
      url: w.permalink,
      tags: w.tags,
    },
  };
}

export default async function WorkPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const w = work.find((x) => x.slug === slug && !x.draft);
  if (!w) notFound();

  const links = (
    [
      ["Article", w.links.article],
      ["Paper", w.links.paper],
      ["Code", w.links.github],
      ["Live", w.links.live],
    ] satisfies [string, string | undefined][]
  ).filter((l): l is [string, string] => Boolean(l[1]));

  const ld = graph(
    articleNode({
      section: "Case study",
      title: w.title,
      description: w.summary,
      abstract: w.outcome,
      path: w.permalink,
      keywords: w.tags,
    }),
    breadcrumbNode([
      { name: "Home", path: "/" },
      { name: "Work", path: "/work" },
      { name: w.title, path: w.permalink },
    ]),
  );

  return (
    <article className="mx-auto w-full max-w-3xl px-5 pb-8 pt-6 sm:px-8 sm:pb-12 sm:pt-10">
      <JsonLd data={ld} />
      <Link
        href="/work"
        className="font-mono text-xs text-text/55 hover:text-text"
      >
        &lt; all work
      </Link>
      {w.cover && (
        // The project's own clip leads the page: wider than the text column
        // and rising into place like the home hero (still under reduced motion).
        // Flagships with an intro open on their numbers first.
        <figure className="hero-rise mt-6 -mx-5 flow-root sm:-mx-8 min-[900px]:-mx-16 lg:-mx-32 xl:-mx-48">
          {w.intro ? (
            <CoverIntro item={w.cover} intro={w.intro} frameClassName={COVER_FRAME} />
          ) : (
            <div className={COVER_FRAME}>
              <WorkMedia
                item={w.cover}
                eager
                live
                expandable
                className="h-auto object-contain"
              />
            </div>
          )}
          {w.cover.caption && (
            <figcaption className="mt-2 px-5 text-sm text-text/60 sm:px-0">
              {w.cover.caption}
            </figcaption>
          )}
        </figure>
      )}

      <p className="mt-8 font-mono text-[11px] uppercase tracking-widest text-text/55">
        {KIND_LABEL[w.kind]} · {w.client} · {w.year}
      </p>
      <h1 className="mt-2 text-balance text-3xl font-bold leading-tight sm:text-4xl">
        {w.title}
      </h1>
      <p className="mt-3 text-pretty text-lg text-text/70">{w.summary}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {w.tags.map((t) => (
          <Badge key={t}>{t}</Badge>
        ))}
      </div>
      <p className="mt-6 border-l-2 border-accent pl-4 text-text/85">
        {w.outcome}
      </p>

      <dl className="mt-8 grid gap-x-8 gap-y-4 border-y border-divider py-5 font-mono text-xs sm:grid-cols-3">
        {w.role && (
          <div>
            <dt className="uppercase tracking-widest text-text/50">Role</dt>
            <dd className="mt-1 text-text/85">{w.role}</dd>
          </div>
        )}
        {w.stack.length > 0 && (
          <div className="sm:col-span-2">
            <dt className="uppercase tracking-widest text-text/50">Stack</dt>
            <dd className="mt-1 text-text/85">{w.stack.join(" · ")}</dd>
          </div>
        )}
        {links.length > 0 && (
          <div className="sm:col-span-3">
            <dt className="uppercase tracking-widest text-text/50">Links</dt>
            <dd className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
              {links.map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  {...(href.startsWith("/")
                    ? {}
                    : { target: "_blank", rel: "noopener noreferrer" })}
                  className="text-link hover:underline"
                >
                  {label} &gt;
                </a>
              ))}
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-10">
        {splitAtMarkers(w.body).map((part, i) =>
          part.type === "html" ? (
            <div
              key={i}
              className="prose"
              dangerouslySetInnerHTML={{ __html: part.html }}
            />
          ) : (
            <InlineMedia key={i} media={w.inline[part.key]} />
          ),
        )}
      </div>

      {w.gallery.length > 0 && (
        <section aria-labelledby="gallery" className="mt-12 -mx-5 sm:-mx-8 min-[900px]:-mx-16 lg:-mx-32 xl:-mx-48">
          <h2
            id="gallery"
            className="px-5 font-mono text-xs uppercase tracking-[0.15em] text-text/60 sm:px-0"
          >
            Screens
          </h2>
          <div className="mt-4">
            <GalleryViewer items={w.gallery} />
          </div>
        </section>
      )}

      <div className="mt-10 border-t border-divider pt-6">
        <Link
          href="/#contact"
          className="font-mono text-sm text-link hover:underline"
        >
          &gt; talk to me about work like this
        </Link>
      </div>
    </article>
  );
}
