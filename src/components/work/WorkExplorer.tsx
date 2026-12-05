"use client";

import { useMemo, useState } from "react";
import type { Work } from "#content";
import { cn } from "@/lib/cn";
import { KIND_LABEL, WorkGrid, type WorkCardItem } from "./WorkGrid";

type Kind = Work["kind"];
type Item = WorkCardItem & { kind: Kind };

const ORDER: Kind[] = ["agents", "research", "ml", "3d", "product", "earlier"];

/**
 * Filter chips over every published project. With `featuredAbove`, the
 * unfiltered view leaves out the flagships already shown above it; a kind
 * filter still lists every match.
 */
export function WorkExplorer({
  items,
  featuredAbove = false,
}: {
  items: Item[];
  featuredAbove?: boolean;
}) {
  const [kind, setKind] = useState<Kind | "all">("all");

  const counts = useMemo(() => {
    const c = new Map<Kind, number>();
    for (const w of items) c.set(w.kind, (c.get(w.kind) ?? 0) + 1);
    return c;
  }, [items]);

  const rest = featuredAbove ? items.filter((w) => !w.featured) : items;
  const shown = kind === "all" ? rest : items.filter((w) => w.kind === kind);
  const chips: (Kind | "all")[] = [
    "all",
    ...ORDER.filter((k) => counts.has(k)),
  ];

  return (
    <div>
      <div
        role="group"
        aria-label="Filter projects"
        className="flex flex-wrap gap-2"
      >
        {chips.map((k) => {
          const active = k === kind;
          const n = k === "all" ? rest.length : counts.get(k);
          return (
            <button
              key={k}
              type="button"
              aria-pressed={active}
              onClick={() => setKind(k)}
              className={cn(
                "inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-[2px] border px-3 font-mono text-xs transition-colors duration-150 sm:min-h-[2.25rem]",
                active
                  ? "border-text bg-text text-bg"
                  : "border-divider text-text/75 hover:border-text/40 hover:text-text",
              )}
            >
              {k === "all" ? (featuredAbove ? "Everything else" : "All") : KIND_LABEL[k]}{" "}
              <span className={active ? "text-bg/70" : "text-text/65"}>{n}</span>
            </button>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {shown.length} projects shown
      </p>
      <div className="mt-4">
        <WorkGrid items={shown} />
      </div>
    </div>
  );
}
