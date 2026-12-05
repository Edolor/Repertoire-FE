"use client";

import Link from "next/link";
import { Eyebrow } from "@/components/primitives/Eyebrow";
import { openCommandPalette } from "@/components/layout/Header";

/** The main sections, as the footer lists them. */
export const DESTINATIONS = [
  { href: "/work", label: "Work", note: "Case studies: agents, evaluation, ML research." },
  { href: "/writing", label: "Writing", note: "Notes on building and measuring AI agents." },
  { href: "/about", label: "About", note: "Background, experience and awards." },
  { href: "/research", label: "Research", note: "A PST 2025 paper and a Mitacs award." },
  { href: "/#contact", label: "Contact", note: "Email me or use the form on the home page." },
];

type ErrorHeroProps = {
  /** Status code for the eyebrow, e.g. "404". */
  code: string;
  title: React.ReactNode;
  lede: React.ReactNode;
  actions: React.ReactNode;
  panel: React.ReactNode;
};

/**
 * Same frame as the home hero: copy on the left 7 tracks, a 1px system panel
 * on the right 5, stacking on phones with the panel under the buttons.
 */
export function ErrorHero({ code, title, lede, actions, panel }: ErrorHeroProps) {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-stretch lg:gap-16">
      <div className="min-w-0">
        <Eyebrow>{code}</Eyebrow>
        <h1 className="t-display mt-3 max-w-[15ch] text-text">{title}</h1>
        <div className="mt-4 max-w-xl text-[15px] leading-snug text-text/70 sm:text-base sm:leading-relaxed">
          {lede}
        </div>
        <div className="mt-6 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center">
          {actions}
        </div>
      </div>
      {/* The panel hugs its rows: no empty grid paper under the last line. */}
      <div className="flex min-w-0 lg:self-start">{panel}</div>
    </div>
  );
}

/**
 * The five sections as one strip, split by vertical rules on desktop like
 * the hero's proof strip, hairline rows on phones. Ends with the ⌘K hint
 * where the header shows its ⌘K chip (wide screens with hover).
 */
export function Destinations({ heading = "Destinations" }: { heading?: string }) {
  return (
    <section aria-labelledby="destinations" className="mt-12 sm:mt-16">
      <Eyebrow as="h2" id="destinations" className="text-text/80">
        {heading}
      </Eyebrow>
      <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-5 lg:gap-x-0">
        {DESTINATIONS.map((d) => (
          <li
            key={d.href}
            className="border-t border-divider last:border-b sm:last:odd:col-span-2 sm:last:border-b-0 lg:border-l lg:border-t-0 lg:pl-6 lg:pr-6 lg:first:border-l-0 lg:first:pl-0 lg:last:odd:col-span-1"
          >
            <Link
              href={d.href}
              className="group flex min-h-[2.75rem] items-baseline justify-between gap-4 py-3 sm:flex-col sm:items-stretch sm:justify-start sm:gap-2 sm:py-4 lg:-mx-2 lg:px-2 lg:py-0"
            >
              <span className="flex flex-1 items-baseline justify-between gap-3">
                <span className="t-item transition-colors duration-150 group-hover:text-link group-focus-visible:text-link">
                  {d.label}
                </span>
                <span
                  aria-hidden
                  className="font-mono text-[13px] text-text/45 transition-[color,transform] duration-300 ease-[cubic-bezier(.4,0,.2,1)] group-hover:translate-x-1 group-hover:text-link group-focus-visible:translate-x-1 group-focus-visible:text-link motion-reduce:transition-none"
                >
                  &rarr;
                </span>
              </span>
              <span className="hidden text-[14px] leading-snug text-text/70 sm:block">{d.note}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 hidden items-center gap-2 font-mono text-[13px] text-text/70 lg:[@media(hover:hover)]:flex">
        Looking for something specific?
        <button
          type="button"
          onClick={openCommandPalette}
          className="hit u-host inline-flex items-center gap-2 text-link"
        >
          <span className="link-underline">Search the site</span>
          <kbd className="rounded-[2px] border border-current px-1 font-mono text-[12px] leading-[1.4]">&#8984;K</kbd>
        </button>
      </p>
    </section>
  );
}
