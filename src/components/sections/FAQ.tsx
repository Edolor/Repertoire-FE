import { Section } from "@/components/primitives/Section";
import { Reveal } from "@/components/primitives/Reveal";
import { FAQ as ITEMS } from "@/content/site";
import { FaqAccordion } from "./FaqAccordion";

// Answer-first Q&A as a hairline accordion. Every answer stays in the DOM,
// and the same content is mirrored as FAQPage JSON-LD on the home page.
export function FAQ() {
  return (
    <Section
      id="faq"
      eyebrow="FAQ"
      title="Questions, answered directly"
      intro="The things people ask before reaching out."
    >
      <Reveal>
        <FaqAccordion items={ITEMS} />
      </Reveal>
    </Section>
  );
}
