import Link from "next/link";
import type { Work } from "#content";
import { RevealGroup, RevealItem } from "@/components/primitives/Reveal";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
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
    <RevealGroup
      className={cn(
        "grid gap-5 sm:gap-6",
        large ? "md:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3",
      )}
    >
      {items.map((w) => (
        <RevealItem key={w.slug} className="h-full">
          <article className="group relative flex h-full flex-col border border-divider bg-surface transition-colors duration-200 hover:border-text/40 motion-reduce:transition-none">
            <Link href={w.permalink} className="flex h-full flex-col">
              {w.cover && (
                <div
                  className={cn(
                    "overflow-hidden border-b border-divider bg-bg",
                    large ? "aspect-[16/10]" : "aspect-[16/9]",
                  )}
                >
                  <WorkMedia item={w.cover} />
                </div>
              )}
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-widest text-text/60">
                  <span>{w.client}</span>
                  {w.year && <span>{w.year}</span>}
                </div>
                <h3
                  className={cn(
                    "mt-3 font-bold leading-snug transition-colors group-hover:text-accent-2",
                    large ? "text-xl" : "text-lg",
                  )}
                >
                  {w.title}
                </h3>
                <p className="mt-2 text-sm text-text/70">{w.summary}</p>
                {large && (
                  <p className="mt-3 text-sm text-text/85">{w.outcome}</p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {w.tags.slice(0, large ? 6 : 4).map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
                </div>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-5 font-mono text-xs text-accent-2">
                  <span className="group-hover:underline">
                    {w.locked ? "read the writeup (NDA-safe)" : "read the writeup"}
                  </span>
                  <span aria-hidden>&gt;</span>
                </span>
              </div>
            </Link>
          </article>
        </RevealItem>
      ))}
    </RevealGroup>
  );
}
