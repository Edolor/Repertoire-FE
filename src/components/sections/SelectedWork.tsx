import { publishedWork } from "@/lib/content";
import { Section } from "@/components/primitives/Section";
import { WorkShowcase } from "@/components/work/WorkShowcase";
import { ButtonLink } from "@/components/ui/Button";

export function SelectedWork() {
  const all = publishedWork;
  const featured = all.filter((w) => w.featured).slice(0, 4);

  return (
    <Section
      id="selected-work"
      eyebrow="Selected work"
      title="AI work I've shipped"
      intro="Agents, evaluation, and research, each with screens, the decisions behind it, and what I'd change. Client work is described without client names."
    >
      <WorkShowcase items={featured} />
      <div className="mt-8">
        <ButtonLink href="/work" variant="secondary">
          {`See all work (${all.length})`}
        </ButtonLink>
      </div>
    </Section>
  );
}
