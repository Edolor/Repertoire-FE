import type { Metadata } from "next";
import Link from "next/link";
import { RESEARCH, PERSON, ACADEMIC_FOUNDATION } from "@/content/site";
import { ResearchList } from "@/components/research/ResearchList";
import { PageHeader } from "@/components/primitives/PageHeader";
import { Eyebrow } from "@/components/primitives/Eyebrow";
import { publishedPosts } from "@/lib/content";
import { JsonLd } from "@/components/JsonLd";
import { graph, abs, breadcrumbNode, SITE_URL } from "@/lib/seo";

const RESEARCH_DESCRIPTION =
  "Research & publications by Aghoghomena Akasukpe: a peer-reviewed paper at PST 2025 (IEEE Xplore) and a $35K Mitacs BSI award for agentic AI work: external evidence the engineering holds up under scrutiny.";

// Posts that expand on the research (cross-link, not duplicated content).
const RELATED_POSTS = publishedPosts
  .filter((p) => p.tags.includes("research"))
  .slice(0, 3);

export const metadata: Metadata = {
  title: "Research",
  description: RESEARCH_DESCRIPTION,
  alternates: { canonical: "/research" },
  openGraph: {
    type: "website",
    url: "/research",
    title: `Research | ${PERSON.name}`,
    description: RESEARCH_DESCRIPTION,
  },
};

const researchLd = graph(
  {
    "@type": "CollectionPage",
    "@id": `${SITE_URL}/research#collection`,
    url: abs("/research"),
    name: "Research & publications",
    description: RESEARCH_DESCRIPTION,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: { "@id": `${SITE_URL}/#person` },
    hasPart: RESEARCH.map((r) => ({
      "@type": "CreativeWork",
      name: r.title,
      url: r.href,
      abstract: r.why,
    })),
  },
  breadcrumbNode([
    { name: "Home", path: "/" },
    { name: "Research", path: "/research" },
  ]),
);

export default function ResearchPage() {
  return (
    <div className="mx-auto w-full max-w-content px-gutter pb-12 pt-6 sm:pb-16 sm:pt-10">
      <JsonLd data={researchLd} />

      <PageHeader
        eyebrow="Research & publications"
        title="External evidence, in plain language"
        intro="Peer review and competitive funding are external evidence the work holds up under scrutiny by people whose job is to find holes in it. I hold my engineering to the same bar."
      />

      <section aria-labelledby="publications" className="mt-6 sm:mt-8">
        <h2 id="publications" className="sr-only">
          Publications &amp; funding
        </h2>
        <ResearchList items={RESEARCH} wide />
      </section>

      {/* Academic foundation */}
      <section aria-labelledby="foundation" className="mt-10">
        <Eyebrow as="h2" id="foundation">
          Academic foundation
        </Eyebrow>
        <ul className="mt-4 divide-y divide-divider border-y border-divider">
          {ACADEMIC_FOUNDATION.map((f) => (
            <li key={f} className="flex gap-3 py-4 text-[15px] leading-normal text-text/80">
              <span aria-hidden className="font-mono text-link">
                &gt;
              </span>
              <span>{f}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-text/90">
          The full timeline lives on the{" "}
          <Link href="/about" className="hit link-underline text-link">
            about page
          </Link>
          .
        </p>
      </section>

      {RELATED_POSTS.length > 0 && (
        <section aria-labelledby="related" className="mt-10">
          <Eyebrow as="h2" id="related">
            Related writing
          </Eyebrow>
          <ul className="mt-4 divide-y divide-divider border-y border-divider">
            {RELATED_POSTS.map((p) => (
              <li key={p.slug}>
                <Link
                  href={p.permalink}
                  className="row-fill flex flex-col gap-1 py-4 sm:-mx-4 sm:flex-row sm:items-baseline sm:justify-between sm:px-4"
                >
                  <span aria-hidden className="row-fill-bg" />
                  <span className="row-fill-ink text-text/85">
                    {p.title}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-text/70 sm:pl-6">
                    read &gt;
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
