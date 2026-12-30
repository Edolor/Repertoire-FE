import Link from "next/link";
import { RevealGroup, RevealItem } from "@/components/primitives/Reveal";
import { cn } from "@/lib/cn";
import { CardArrow } from "./CardArrow";
import { WorkMedia } from "./WorkMedia";
import type { WorkCardItem } from "./WorkGrid";

/**
 * Home "Selected work" cards. The first item becomes a split feature card
 * on large screens; the rest sit three across below it. Phones and tablets
 * show three cards, so the two-across rows come out even. The /work index
 * keeps the plainer WorkGrid, with the same card padding, gaps and hover.
 */
export function WorkShowcase({ items }: { items: WorkCardItem[] }) {
  return (
    // grid-cols-1 caps the phone column at the screen. Without it Safari sizes
    // the column to the covers' own video width.
    <RevealGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((w, i) => (
        <RevealItem
          key={w.slug}
          className={cn(
            "h-full",
            i === 0 && "sm:col-span-2 lg:col-span-3",
            i === 3 && "hidden lg:block",
          )}
        >
          <ShowcaseCard item={w} featured={i === 0} />
        </RevealItem>
      ))}
    </RevealGroup>
  );
}

function ShowcaseCard({
  item: w,
  featured,
}: {
  item: WorkCardItem;
  featured: boolean;
}) {
  return (
    <article className="group h-full rounded-md border border-divider bg-surface transition-colors duration-150 ease-[cubic-bezier(.4,0,.2,1)] hover:border-text/40 focus-within:border-text/40 motion-reduce:transition-none">
      <Link
        href={w.permalink}
        className={cn(
          "flex h-full flex-col rounded-md",
          featured &&
            "lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16",
        )}
      >
        {w.cover && (
          <div
            className={cn(
              "m-2 overflow-hidden rounded bg-bg",
              featured
                ? "aspect-video lg:mr-0 lg:aspect-auto lg:min-h-[18rem]"
                : "aspect-video",
            )}
          >
            {/* The hover zoom needs a pointer; touch screens get the whole frame. */}
            <div className="h-full w-full scale-[1.04] [@media(hover:none)]:scale-100 transition-transform duration-300 ease-[cubic-bezier(.4,0,.2,1)] group-focus-within:scale-100 group-hover:scale-100 motion-reduce:scale-100 motion-reduce:transition-none">
              <WorkMedia item={w.cover} />
            </div>
          </div>
        )}
        <div
          className={cn(
            "flex flex-1 flex-col p-4 pt-2 sm:p-6 sm:pt-4",
            featured && "lg:py-8 lg:pl-0 lg:pr-6",
          )}
        >
          <ul className="flex flex-wrap gap-1.5">
            {w.tags.slice(0, featured ? 4 : 3).map((t) => (
              <li
                key={t}
                className="rounded-[2px] border border-text/15 px-2 py-1 font-mono text-[11px] uppercase leading-none tracking-[0.12em] text-text/70"
              >
                {t}
              </li>
            ))}
          </ul>
          <h3
            className={cn(
              "t-item mt-4 transition-colors duration-150 group-focus-within:text-link group-hover:text-link",
              !featured && "line-clamp-2 lg:min-h-[2lh]",
            )}
          >
            {w.title}
          </h3>
          {featured && (
            <p className="mt-3 text-pretty text-[15px] leading-normal text-text/75">
              {w.summary}
            </p>
          )}
          <p
            className={cn(
              "mt-3 text-pretty sm:line-clamp-3 text-[15px] leading-normal text-text/70",
              featured && "hidden sm:block",
            )}
          >
            {featured ? w.outcome : w.summary}
          </p>
          <div className="mt-auto flex items-center justify-between gap-4 pt-4">
            <span className="t-label">
              {w.year}
              {w.locked && <span className="ml-3">NDA-safe writeup</span>}
            </span>
            <CardArrow />
          </div>
        </div>
      </Link>
    </article>
  );
}
