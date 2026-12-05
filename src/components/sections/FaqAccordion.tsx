"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/cn";
import { PlusIcon } from "@/components/primitives/PlusIcon";

type Item = { q: string; a: string };

/**
 * Hairline accordion. Answers stay in the DOM when closed (answer engines
 * read them, and they mirror the FAQPage JSON-LD); a closed panel is only
 * collapsed and made invisible, so it drops out of the tab order and the
 * accessibility tree.
 */
export function FaqAccordion({ items }: { items: Item[] }) {
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]));
  const base = useId();
  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    // Pulled out by the rows' padding: rules and hover fill share one
    // width and the text stays on the column edge.
    <div className="-mx-3 border-b border-divider sm:-mx-4">
      {items.map((item, i) => {
        const isOpen = open.has(i);
        const btn = `${base}-q${i}`;
        const panel = `${base}-a${i}`;
        return (
          <div key={item.q} className="border-t border-divider">
            <h3>
              <button
                type="button"
                id={btn}
                aria-expanded={isOpen}
                aria-controls={panel}
                onClick={() => toggle(i)}
                className="row-fill group flex w-full items-center justify-between gap-6 px-3 py-5 text-left sm:px-4"
              >
                <span aria-hidden className="row-fill-bg" />
                <span className="t-item row-fill-ink">{item.q}</span>
                <span
                  aria-hidden
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-full border border-text/15 text-text/70 transition-[transform,border-color] duration-300 ease-[cubic-bezier(.4,0,.2,1)] group-hover:border-text/40 motion-reduce:transition-none",
                    isOpen && "rotate-45",
                  )}
                >
                  <PlusIcon />
                </span>
              </button>
            </h3>
            <div
              id={panel}
              role="region"
              aria-labelledby={btn}
              className={cn(
                "grid transition-[grid-template-rows,margin,visibility] duration-300 ease-[cubic-bezier(.4,0,.2,1)] motion-reduce:transition-none",
                isOpen
                  ? "visible -mt-2 grid-rows-[1fr]"
                  : "invisible grid-rows-[0fr]",
              )}
            >
              <div className="overflow-hidden">
                <p className="pb-5 pl-3 pr-12 leading-[1.55] text-text/70 sm:pl-4">
                  <span className="block max-w-[34rem]">{item.a}</span>
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
