import { Section } from "@/components/primitives/Section";
import { Reveal } from "@/components/primitives/Reveal";
import { OpenFirstFromMd } from "@/components/primitives/OpenFirstFromMd";
import { PlusIcon } from "@/components/primitives/PlusIcon";
import { PILLARS } from "@/content/site";

// Heading on the left (sticky on large screens), capability rows on the
// right. The detail sits in a native <details>, so it opens without
// JavaScript and keyboard users get the toggle for free.
export function WorkWithMe() {
  return (
    <Section
      id="how-i-build"
      split
      eyebrow="Capabilities"
      title="Agents, evals and client features"
      intro="Agent infrastructure, evaluation and tracing, and LLM features shipped to clients."
    >
      <OpenFirstFromMd className="-mx-3 border-b border-divider sm:-mx-4">
        {PILLARS.map((p, idx) => (
          <Reveal key={p.id} delay={idx * 0.06}>
            <details className="cap-details group border-t border-divider">
              <summary className="row-fill flex cursor-pointer list-none items-baseline gap-4 px-3 py-5 sm:gap-6 sm:px-4 [&::-webkit-details-marker]:hidden">
                <span aria-hidden className="row-fill-bg" />
                <span className="t-label w-6 shrink-0 tabular-nums">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="t-item row-fill-ink">{p.name}</h3>
                  <p className="mt-2 text-base leading-snug text-text/90">
                    {p.tagline}
                  </p>
                  <p className="mt-1.5 max-w-[52ch] text-balance text-[15px] leading-normal text-text/70">
                    {p.summary}
                  </p>
                </div>
                <span
                  aria-hidden
                  className="grid h-8 w-8 shrink-0 place-items-center self-start rounded-full border border-text/15 text-text/70 transition-[transform,border-color] duration-300 ease-[cubic-bezier(.4,0,.2,1)] group-hover:border-text/40 group-open:rotate-45 motion-reduce:transition-none"
                >
                  <PlusIcon />
                </span>
              </summary>
              <div className="px-3 pb-5 sm:pl-16 sm:pr-4">
                <p className="max-w-[34rem] text-[15px] leading-normal text-text/75">
                  {p.body}
                </p>
                <ul className="t-label mt-4 flex flex-wrap gap-x-4 gap-y-1">
                  {p.stack.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            </details>
          </Reveal>
        ))}
      </OpenFirstFromMd>
    </Section>
  );
}
