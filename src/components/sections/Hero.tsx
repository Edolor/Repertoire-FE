import Link from "next/link";
import { AgentGraph } from "@/components/interactive/AgentGraph";
import { ButtonLink } from "@/components/ui/Button";
import { RevealGroup, RevealItem } from "@/components/primitives/Reveal";
import { PERSON, PROOF } from "@/content/site";
import { cn } from "@/lib/cn";
import { HeroHeadline } from "./HeroHeadline";

// The hero's own line above the headline. PERSON.role stays the formal
// title used in metadata and bylines.
const EYEBROW = "Senior AI engineer";

export function Hero() {
  return (
    <section
      id="hero"
      aria-labelledby="hero-heading"
      className="relative mx-auto w-full max-w-content px-gutter pb-8 pt-6 lg:pb-16 lg:pt-10"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-stretch lg:gap-16">
        <div>
          <p className="hero-rise t-label">
            <span className="text-link">&gt;</span> {EYEBROW}
          </p>
          <HeroHeadline text={PERSON.outcome} />
          <p
            className="hero-rise mt-4 max-w-xl text-[15px] leading-snug text-text/70 sm:text-base sm:leading-relaxed"
            style={{ animationDelay: "0.5s" }}
          >
            {PERSON.signature}
          </p>
          <div
            className="hero-rise mt-6 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center"
            style={{ animationDelay: "0.66s" }}
          >
            <ButtonLink
              href="/#contact"
              variant="primary"
              size="md"
              className="w-full sm:w-auto"
              data-umami-event="get-in-touch"
              data-umami-event-place="hero"
            >
              Get in touch
            </ButtonLink>
            {/* Phones get Resume from the header, so the hero keeps one CTA. */}
            <ButtonLink
              href={PERSON.resume}
              target="_blank"
              variant="secondary"
              size="md"
              className="hidden sm:inline-flex"
              data-umami-event="resume-download"
              data-umami-event-place="hero"
            >
              Resume
            </ButtonLink>
            <ButtonLink
              href={PERSON.github}
              target="_blank"
              variant="ghost"
              size="md"
              className="hidden sm:inline-flex"
            >
              GitHub
            </ButtonLink>
          </div>
        </div>
        {/* The graph needs the side column; below lg it would sit in a narrow
            box with dead space beside it, so the proof strip moves up instead. */}
        <div
          className="hero-rise hidden w-full lg:block"
          style={{ animationDelay: "0.34s" }}
        >
          <AgentGraph />
        </div>
      </div>

      {/* Proof strip. Phones: label and value side by side on hairline rows.
          Tablets: two columns. Desktop: four cells split by vertical rules,
          the first flush with the column edge. */}
      <RevealGroup
        stagger={0.1}
        className="mt-8 grid grid-cols-1 sm:mt-10 sm:grid-cols-2 sm:gap-x-8 lg:-ml-6 lg:grid-cols-4 lg:gap-x-0"
      >
        {PROOF.map((p) => (
          <RevealItem
            key={p.label}
            className="grid grid-cols-[88px_1fr] items-baseline gap-x-4 border-t border-divider py-3 last:border-b sm:flex sm:flex-col sm:items-stretch sm:py-4 sm:last:border-b-0 lg:border-l lg:border-t-0 lg:py-0 lg:pl-6 lg:pr-6 lg:first:border-l-0"
          >
            <p className="t-label">{p.label}</p>
            {/* One item per line with the bullet on the left, so a wrapped
                item never ends a line on a separator. */}
            <ul
              className={cn(
                "space-y-1 text-base font-light leading-snug tracking-[-0.01em] text-text sm:mt-2",
                // Phones: stacked links get a little air so their tap areas
                // do not overlap.
                p.items.some((i) => i.href) && "max-sm:[&>li]:py-1",
              )}
            >
              {p.items.map((item) => (
                <li
                  key={item.text}
                  className={cn(
                    "grid grid-cols-[0.75rem_1fr]",
                    item.mobile === false && "max-sm:hidden",
                  )}
                >
                  <span aria-hidden className="text-text/45">
                    ·
                  </span>
                  {/* Links stay inline inside a span, so a wrapped link is
                      underlined line by line rather than across its box. */}
                  {item.href ? (
                    <span>
                      {item.href.startsWith("http") ? (
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link-underline hit box-decoration-clone hover:text-link"
                        >
                          {item.text}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      ) : (
                        <Link
                          href={item.href}
                          className="link-underline hit box-decoration-clone hover:text-link"
                        >
                          {item.text}
                        </Link>
                      )}
                    </span>
                  ) : (
                    <span>{item.text}</span>
                  )}
                </li>
              ))}
            </ul>
          </RevealItem>
        ))}
      </RevealGroup>
    </section>
  );
}
