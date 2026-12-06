import type { Metadata } from "next";
import Link from "next/link";
import { publishedWork } from "@/lib/content";
import { WorkGrid } from "@/components/work/WorkGrid";
import { WorkExplorer } from "@/components/work/WorkExplorer";
import { PageHeader } from "@/components/primitives/PageHeader";
import { Eyebrow } from "@/components/primitives/Eyebrow";
import { JsonLd } from "@/components/JsonLd";
import { graph, abs, breadcrumbNode, SITE_URL } from "@/lib/seo";
import { PERSON } from "@/content/site";

const WORK_DESCRIPTION =
  "AI agents, LLM evaluation and ML research by Aghoghomena Akasukpe: MCP tool calling, a five-framework agent benchmark, an agentic video editor, LLM auditors under prompt injection, and earlier product work. Client work is described without client names.";

export const metadata: Metadata = {
  title: "Work",
  description: WORK_DESCRIPTION,
  alternates: { canonical: "/work" },
  openGraph: {
    type: "website",
    url: "/work",
    title: `Work | ${PERSON.name}`,
    description: WORK_DESCRIPTION,
  },
};

const workLd = graph(
  {
    "@type": "CollectionPage",
    "@id": `${SITE_URL}/work#collection`,
    url: abs("/work"),
    name: "Selected work",
    description: WORK_DESCRIPTION,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: { "@id": `${SITE_URL}/#person` },
    hasPart: publishedWork.map((w) => ({
      "@type": "CreativeWork",
      name: w.title,
      url: abs(w.permalink),
      abstract: w.summary,
    })),
  },
  breadcrumbNode([
    { name: "Home", path: "/" },
    { name: "Work", path: "/work" },
  ]),
);

export default function WorkIndex() {
  const featured = publishedWork.filter((w) => w.featured);
  return (
    <div className="mx-auto w-full max-w-content px-gutter pb-12 pt-6 sm:pb-16 sm:pt-10">
      <JsonLd data={workLd} />

      <PageHeader
        eyebrow="Work"
        title="What I've built"
        intro="AI agents, LLM evaluation, ML research, and the product work before it. Each writeup covers the problem, what I built, the decisions, and what I'd change. Client work is described without client names."
      />

      <section aria-labelledby="flagships" className="mt-6 sm:mt-8">
        <Eyebrow as="h2" id="flagships" className="text-text/80">
          Flagship projects
        </Eyebrow>
        <div className="mt-4">
          <WorkGrid items={featured} large />
        </div>
      </section>

      <section aria-labelledby="all-work" className="mt-12">
        <Eyebrow as="h2" id="all-work" className="text-text/80">
          More projects
        </Eyebrow>
        <div className="mt-4">
          <WorkExplorer items={publishedWork} featuredAbove />
        </div>
      </section>

      {/* Contact CTA */}
      <div className="mt-12 border-t border-divider pt-6">
        <p className="max-w-[36rem] text-text/90">
          Building an agent platform or shipping product end to end?{" "}
          <Link
            href="/#contact"
            className="hit link-underline text-link"
            data-umami-event="get-in-touch"
            data-umami-event-place="work"
          >
            Let&apos;s talk
          </Link>
          , or read the{" "}
          <Link href="/about" className="hit link-underline text-link">
            full background
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
