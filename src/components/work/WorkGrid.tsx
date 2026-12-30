import Link from "next/link";
import type { Work } from "#content";
import { RevealGroup, RevealItem } from "@/components/primitives/Reveal";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { CardArrow } from "./CardArrow";
import { WorkMedia } from "./WorkMedia";

// Derive the card contract from the Velite-validated source of truth instead
// of redeclaring a parallel shape: a schema rename fails here, not at a
// random call site. (Type-only import: elided at runtime.)
export type WorkCardItem = Pick<
  Work,
  "slug" | "permalink" | "client" | "locked" | "title" | "summary" | "outcome" | "tags"
> &
  Partial<Pick<Work, "kind" | "year" | "cover" | "featured">>;

export const KIND_LABEL: Record<Work["kind"], string> = {
  agents: "Agents & MCP",
  research: "LLM research",
  ml: "Machine learning",
  product: "Product engineering",
  "3d": "3D & creative",
  earlier: "Earlier work",
};

/** The work card grid. Shared by the home teaser and the /work index. */
export function WorkGrid({
  items,
  large = false,
}: {
  items: WorkCardItem[];
  /** Two-up cards with tall cover media, for flagships. */
  large?: boolean;
}) {
  return (
    // grid-cols-1 caps the phone column at the screen. Without it Safari sizes
    // the column to the covers' own video width.
    <RevealGroup
      className={cn(
        "grid grid-cols-1 gap-4",
        large ? "md:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3",
      )}
    >
      {items.map((w) => (
        <RevealItem key={w.slug} className="h-full">
          <article className="group relative flex h-full flex-col rounded-md border border-divider bg-surface transition-colors duration-150 ease-[cubic-bezier(.4,0,.2,1)] hover:border-text/40 focus-within:border-text/40 motion-reduce:transition-none">
            <Link href={w.permalink} className="flex h-full flex-col rounded-md">
              {w.cover && (
                <div className="m-2 aspect-video overflow-hidden rounded bg-bg">
                  <WorkMedia item={w.cover} />
                </div>
              )}
              <div className="flex flex-1 flex-col p-4 pt-2 sm:p-6 sm:pt-4">
                <div className="t-label flex items-center justify-between gap-2">
                  <span>{w.client}</span>
                  {w.year && <span>{w.year}</span>}
                </div>
                {/* Titles reserve two lines only three-up, where a short title
                    would otherwise sit higher than its neighbours. */}
                <h3
                  className={cn(
                    "t-item mt-3 line-clamp-2 transition-colors duration-150 group-focus-within:text-link group-hover:text-link",
                    !large && "lg:min-h-[2lh]",
                  )}
                >
                  {w.title}
                </h3>
                {/* Phones get the home page's compact card: three lines of summary,
                    three tags, no outcome. Flagships keep three lines everywhere
                    so the pair stays one height. */}
                <p
                  className={cn(
                    "mt-2 text-pretty text-[15px] leading-normal text-text/70",
                    large ? "line-clamp-3" : "max-sm:line-clamp-3",
                  )}
                >
                  {w.summary}
                </p>
                {large && (
                  <p className="mt-3 hidden text-[15px] leading-normal text-text/85 sm:block">
                    <span className="line-clamp-2">{w.outcome}</span>
                  </p>
                )}
                <div className="mt-auto pt-4">
                  <div className="flex flex-wrap gap-2">
                    {w.tags.slice(0, large ? 6 : 4).map((t, i) => (
                      <Badge key={t} className={cn(i >= 3 && "max-sm:hidden")}>
                        {t}
                      </Badge>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-4">
                    <span className="font-mono text-[13px] text-link">
                      {w.locked ? "read the writeup (NDA-safe)" : "read the writeup"}
                    </span>
                    <CardArrow />
                  </div>
                </div>
              </div>
            </Link>
          </article>
        </RevealItem>
      ))}
    </RevealGroup>
  );
}
