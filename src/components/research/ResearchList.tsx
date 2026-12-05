import { Reveal } from "@/components/primitives/Reveal";
import type { ResearchItem } from "@/content/site";

// Re-export so existing importers of the card contract keep one import path.
export type { ResearchItem };

/** Research / publication cards. Shared so the page and any teaser stay in sync. */
export function ResearchList({
  items,
  wide = false,
}: {
  items: ResearchItem[];
  // wide: three across from lg (the full page). The OS window stays at two.
  wide?: boolean;
}) {
  return (
    <div
      className={
        wide
          ? "grid gap-4 md:grid-cols-2 md:[&>*:last-child:nth-child(odd)]:col-span-2 lg:grid-cols-3 lg:[&>*:last-child:nth-child(odd)]:col-span-1"
          : "grid gap-4 md:grid-cols-2"
      }
    >
      {items.map((r, idx) => (
        <Reveal key={r.title} delay={idx * 0.05} className="h-full">
          <article className="group relative flex h-full flex-col rounded-md border border-divider bg-surface p-4 transition-colors duration-150 ease-[cubic-bezier(.4,0,.2,1)] hover:border-text/40 focus-within:border-text/40 motion-reduce:transition-none sm:p-6">
            <h3 className="t-item line-clamp-2 transition-colors duration-150 group-hover:text-link">
              {r.title}
            </h3>
            <p className="mt-1 font-mono text-xs text-text/70">{r.venue}</p>
            <p className="mt-3 text-[15px] leading-normal text-text/90">{r.why}</p>
            <a
              href={r.href}
              target="_blank"
              rel="noreferrer"
              className="hit mt-auto inline-flex items-center gap-1.5 pt-4 font-mono text-[13px] text-link"
            >
              <span className="group-hover:underline">{r.hrefLabel}</span>
              <span
                aria-hidden
                className="inline-block transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transition-none"
              >
                &gt;
              </span>
            </a>
          </article>
        </Reveal>
      ))}
    </div>
  );
}
