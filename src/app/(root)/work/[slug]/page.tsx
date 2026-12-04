import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { work } from "#content";
import { publishedWork } from "@/lib/content";
import { figureList, sections } from "@/lib/article-outline";
import { ArticleFrame, Eyebrow, TitleBlock } from "@/components/article/ArticleFrame";
import { ArticleEnhancer } from "@/components/article/ArticleEnhancer";
import { Byline, type BylineField } from "@/components/article/Byline";
import { FactLinks, FactsRail, type Fact } from "@/components/article/FactsRail";
import { RailIndex } from "@/components/article/RailIndex";
import { MobileChapterBar } from "@/components/article/MobileChapterBar";
import { Colophon } from "@/components/article/Colophon";
import { WorkMedia } from "@/components/work/WorkMedia";
import { CoverIntro } from "@/components/work/CoverIntro";
import { InlineCode } from "@/components/article/InlineCode";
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

const GALLERY = { id: "gallery", title: "Screens" };
const COVER_FRAME = "overflow-hidden border-y border-divider bg-bg md:border";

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
  )
    .filter((l): l is [string, string] => Boolean(l[1]))
    .map(([label, href]) => ({ label, href }));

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

  const body = sections(w.body);
  const long = body.length >= 3;
  // The gallery closes the piece: the last entry in the index, numbered and
  // followed like the sections above it.
  const toc = w.gallery.length > 0 ? [...body, GALLERY] : body;
  const figs = figureList(w.body, Infinity);
  const i = publishedWork.findIndex((x) => x.slug === w.slug);
  const next = publishedWork.length > 1 ? publishedWork[(i + 1) % publishedWork.length] : undefined;

  const stack = w.stack.length > 0 ? w.stack.join(", ") : null;
  const facts: Fact[] = [
    ...(w.role ? [{ label: "Role", value: w.role }] : []),
    { label: "Year", value: String(w.year) },
    ...(stack ? [{ label: "Stack", value: stack }] : []),
    ...(links.length ? [{ label: "Links", value: <FactLinks links={links} /> }] : []),
  ];
  // Long pieces carry Year and Role in the byline and Stack and Links in the
  // rail under the index; short ones carry all four in the rail. Below
  // 1280px, where there is no rail, the rail's share sits in a small table
  // under the byline. Once per page either way.
  const bylineFields: BylineField[] = long
    ? [
        { label: "Year", value: String(w.year) },
        ...(w.role ? [{ label: "Role", value: w.role }] : []),
      ]
    : [];
  const railFacts: Fact[] = long ? facts.filter((f) => f.label === "Stack" || f.label === "Links") : facts;

  const cover = w.cover && (
    // The project's own clip leads the page, rising into place like the home
    // hero (still under reduced motion). Flagships open on their numbers first.
    <figure className="hero-rise work-cover">
      {w.intro ? (
        <CoverIntro
          item={w.cover}
          intro={w.intro}
          frameClassName={COVER_FRAME}
          caption={w.cover.caption && <InlineCode text={w.cover.caption} />}
        />
      ) : (
        <>
          <div className={COVER_FRAME}>
            <WorkMedia item={w.cover} eager live expandable className="h-auto object-contain" />
          </div>
          {w.cover.caption && (
            <figcaption className="work-cover-caption">
              <InlineCode text={w.cover.caption} />
            </figcaption>
          )}
        </>
      )}
    </figure>
  );

  return (
    <>
      <JsonLd data={ld} />
      <ArticleFrame
        long={long}
        cover={cover}
        head={
          <TitleBlock
            eyebrow={<Eyebrow href="/work" parts={[KIND_LABEL[w.kind], w.client, String(w.year)]} />}
            title={w.title}
            dek={w.outcome}
            byline={<Byline fields={bylineFields} />}
          >
            {railFacts.length > 0 && <FactsRail facts={railFacts} variant="inline" />}
          </TitleBlock>
        }
        bar={long ? <MobileChapterBar sections={toc} /> : undefined}
        rail={
          long ? (
            <RailIndex sections={toc} figures={figs} facts={railFacts} />
          ) : (
            <FactsRail facts={facts} variant="rail" />
          )
        }
        end={<Colophon next={next && { title: next.title, href: next.permalink }} />}
      >
        <ArticleEnhancer>
          {splitAtMarkers(w.body).map((part, k) =>
            part.type === "html" ? (
              <div key={k} className="prose article-prose" dangerouslySetInnerHTML={{ __html: part.html }} />
            ) : (
              <InlineMedia key={k} media={w.inline[part.key]} />
            ),
          )}
          {/* Inside the enhancer, so its # link copies and jumps like the rest. */}
          {w.gallery.length > 0 && (
            <section aria-labelledby={GALLERY.id} className="work-gallery fig-wide max-md:-mx-5">
              <div className="hd hd-2 max-md:mx-5">
                <h2 id={GALLERY.id} className="work-gallery-head">
                  {GALLERY.title}
                </h2>
                <a className="hd-anchor" href={`#${GALLERY.id}`} aria-label={`Copy link to “${GALLERY.title}”`}>
                  <span aria-hidden="true">#</span>
                </a>
              </div>
              <div className="mt-4">
                <GalleryViewer items={w.gallery} />
              </div>
            </section>
          )}
        </ArticleEnhancer>
      </ArticleFrame>
    </>
  );
}
