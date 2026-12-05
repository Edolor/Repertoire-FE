import Link from "next/link";
import Image from "next/image";
import portrait from "@/assets/img/mena.jpg";
import { Section } from "@/components/primitives/Section";
import { ButtonLink } from "@/components/ui/Button";
import { ABOUT_NARRATIVE, PERSON } from "@/content/site";

// Home teaser only. The full experience, education, honours, and testimonials
// live on /about; this stays a short, scannable introduction.
export function AboutTeaser() {
  const [first, second] = ABOUT_NARRATIVE;
  // Lead sentence in full ink, the rest a step back.
  const cut = first.indexOf(". ") + 1;
  const lead = cut > 0 ? first.slice(0, cut) : first;
  const rest = cut > 0 ? first.slice(cut) : "";
  return (
    <Section
      id="about"
      eyebrow="About"
      title="Short version"
      intro={
        <Link href="/about" className="hit link-underline text-link">
          Full background, experience &amp; honours &gt;
        </Link>
      }
    >
      {/* Same tracks as the split sections, so the text lines up with the
          capability rows above. */}
      <div className="grid gap-6 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-12">
        {/* Travels with the text on large screens, so no dead band opens
            under the caption. */}
        <figure className="w-[160px] lg:sticky lg:top-24 lg:self-start">
          <Image
            src={portrait}
            alt={PERSON.name}
            width={160}
            height={200}
            placeholder="blur"
            sizes="160px"
            className="aspect-[4/5] w-full rounded-[2px] object-cover grayscale"
          />
          <figcaption className="t-label mt-2 normal-case tracking-normal">
            <span className="text-link">&gt;</span> {PERSON.name}
          </figcaption>
        </figure>

        <div>
          <div className="max-w-[34rem] space-y-4 leading-[1.55] text-text/70">
            <p>
              <span className="text-text">{lead}</span>
              {rest}
            </p>
            {second && <p>{second}</p>}
          </div>
          {/* Phones: the long primary on its own row, the two short ones
              side by side under it. */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            <ButtonLink href="/about" variant="primary" className="col-span-2 w-full sm:w-auto">
              Full background &amp; experience
            </ButtonLink>
            <ButtonLink href="/research" variant="secondary">
              Research
            </ButtonLink>
            <ButtonLink href={PERSON.github} target="_blank" variant="secondary">
              GitHub
            </ButtonLink>
          </div>
        </div>
      </div>
    </Section>
  );
}
