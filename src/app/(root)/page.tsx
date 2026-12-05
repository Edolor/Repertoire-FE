import { Hero } from "@/components/sections/Hero";
import { WorkWithMe } from "@/components/sections/WorkWithMe";
import { StatementBand } from "@/components/sections/StatementBand";
import { AboutTeaser } from "@/components/sections/AboutTeaser";
import { SelectedWork } from "@/components/sections/SelectedWork";
import { WritingTeaser } from "@/components/sections/WritingTeaser";
import { FAQ } from "@/components/sections/FAQ";
import { ContactSection } from "@/components/sections/ContactSection";
import { FloatingCta } from "@/components/primitives/FloatingCta";
import { JsonLd } from "@/components/JsonLd";
import { graph, personNode, websiteNode, faqNode } from "@/lib/seo";

const homeLd = graph(personNode, websiteNode, faqNode());

export default function HomePage() {
  return (
    <>
      <JsonLd data={homeLd} />
      <Hero />
      <WorkWithMe />
      <StatementBand />
      <AboutTeaser />
      <SelectedWork />
      <WritingTeaser />
      <FAQ />
      <ContactSection />
      <FloatingCta />
    </>
  );
}
