import type { Metadata } from "next";
import Link from "next/link";
import { publishedWork } from "@/lib/content";
import { WorkGrid } from "@/components/work/WorkGrid";
import { WorkExplorer } from "@/components/work/WorkExplorer";
import { PageHeader } from "@/components/primitives/PageHeader";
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
    <div className="mx-auto w-full max-w-content px-5 pb-16 pt-6 sm:px-8 sm:pb-24 sm:pt-10">
      <JsonLd data={workLd} />

      <PageHeader
        eyebrow="Work"
        title="What I've built"
        intro="AI agents, LLM evaluation, ML research, and the product work before it. Each writeup covers the problem, what I built, the decisions, and what I'd change. Client work is described without client names."
      />

      <section aria-labelledby="flagships" className="mt-10 sm:mt-12">
        <h2
          id="flagships"
          className="font-mono text-xs uppercase tracking-[0.15em] text-text/60"
        >
          Flagship projects
        </h2>
        <div className="mt-5">
          <WorkGrid items={featured} large />
        </div>
      </section>

      <section aria-labelledby="all-work" className="mt-16 sm:mt-20">
        <h2
          id="all-work"
          className="font-mono text-xs uppercase tracking-[0.15em] text-text/60"
        >
          More projects
        </h2>
        <div className="mt-5">
          <WorkExplorer items={publishedWork} featuredAbove />
        </div>
      </section>

      {/* Contact CTA */}
      <div className="mt-14 border-t border-divider pt-8 sm:mt-16">
        <p className="max-w-2xl text-pretty text-text/75">
          Building an agent platform or shipping product end to end?{" "}
          <Link href="/#contact" className="link-underline text-link">
            Let&apos;s talk
          </Link>
          , or read the{" "}
          <Link href="/about" className="link-underline text-link">
            full background
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
