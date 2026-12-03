import { Fragment } from "react";
import Link from "next/link";
import { Terminal } from "@/components/interactive/Terminal";
import { AgentGraph } from "@/components/interactive/AgentGraph";
import { ButtonLink } from "@/components/ui/Button";
import { RevealGroup, RevealItem } from "@/components/primitives/Reveal";
import { PERSON, PROOF } from "@/content/site";
import { DashedDivider } from "@/components/primitives/Section";

export function Hero() {
  // CSS-driven per-word mask reveal: real text in the markup (SSR + no-JS safe),
  // reduced-motion turns the animation off in globals.
  const words = PERSON.outcome.split(" ");

  return (
    <section
      id="hero"
      aria-labelledby="hero-heading"
      className="relative mx-auto w-full max-w-content px-5 py-12 sm:px-8 sm:py-16"
    >
      <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <p className="hero-rise font-mono text-xs uppercase tracking-[0.125em] text-text/70">
            <span className="text-accent">&gt;</span> {PERSON.role}
          </p>
          <h1
            id="hero-heading"
            className="t-display mt-4 text-balance font-bold"
          >
            {words.map((w, i) => (
              <Fragment key={i}>
                {i > 0 && " "}
                <span className="hero-word">
                  <span style={{ animationDelay: `${0.12 + i * 0.028}s` }}>{w}</span>
                </span>
              </Fragment>
            ))}
          </h1>
          <p
            className="hero-rise mt-5 max-w-xl text-pretty text-base text-text/70 sm:text-lg"
            style={{ animationDelay: "0.5s" }}
          >
            {PERSON.signature}
          </p>
          <p
            className="hero-rise mt-4 font-mono text-xs text-text/60"
            style={{ animationDelay: "0.58s" }}
          >
            <span className="text-accent">&gt;</span> {PERSON.availability}
          </p>
          <div
            className="hero-rise mt-8 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center"
            style={{ animationDelay: "0.66s" }}
          >
            <ButtonLink href="/#contact" variant="primary" size="lg">
              Get in touch
            </ButtonLink>
            <ButtonLink
              href={PERSON.resume}
              target="_blank"
              variant="outline"
              size="lg"
            >
              Resume
            </ButtonLink>
            <ButtonLink
              href={PERSON.github}
              target="_blank"
              variant="ghost"
              size="lg"
            >
              GitHub
            </ButtonLink>
          </div>
        </div>
        <div
          className="hero-rise flex flex-col gap-4"
          style={{ animationDelay: "0.34s" }}
        >
          <AgentGraph />
          <Terminal />
        </div>
      </div>

      <DashedDivider className="mt-12" />
      {/* Proof bar, above the fold edge. */}
      <RevealGroup className="grid grid-cols-2 gap-x-4 gap-y-6 py-8 sm:grid-cols-4 sm:gap-x-8 sm:py-10">
        {PROOF.map((p) => (
          <RevealItem key={p.label}>
            <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-text/65">
              {p.label}
            </p>
            {p.label === "Research" ? (
              <Link
                href="/research"
                className="link-underline mt-1 inline-block text-sm font-medium text-text/85 hover:text-accent"
              >
                {p.value}
              </Link>
            ) : (
              <p className="mt-1 text-sm font-medium text-text/85">{p.value}</p>
            )}
          </RevealItem>
        ))}
      </RevealGroup>
      <DashedDivider />
    </section>
  );
}
