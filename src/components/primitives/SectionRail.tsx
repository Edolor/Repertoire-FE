"use client";

import { usePathname } from "next/navigation";
import { useActiveSection } from "@/hooks/useActiveSection";
import { cn } from "@/lib/cn";
import { HOME_SECTIONS } from "@/content/sections";

const SECTIONS = HOME_SECTIONS;

/**
 * Desktop spec-rail: a fixed vertical index of the page. The active section
 * (from a shared IntersectionObserver) gets a longer accent tick + label.
 * Shown only on wide viewports where it clears the centered content column,
 * and hidden while the agent shell panel is open (globals.css).
 */
export function SectionRail() {
  const pathname = usePathname();
  const active = useActiveSection(SECTIONS.map((s) => s.id));
  if (pathname !== "/") return null;

  return (
    <nav
      aria-label="Section navigation"
      className="section-rail fixed right-6 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end min-[1480px]:flex"
    >
      {SECTIONS.map((s) => {
        const on = active === s.id;
        return (
          <a
            key={s.id}
            href={`/#${s.id}`}
            className="group flex items-center gap-2 py-2"
            aria-current={on ? "true" : undefined}
          >
            <span
              className={cn(
                "font-mono text-[11px] uppercase tracking-[0.12em] transition-opacity duration-150",
                on
                  ? "text-link opacity-100"
                  : "text-text/70 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
              )}
            >
              {s.label}
            </span>
            <span
              className={cn(
                "h-px transition-[width,background-color] duration-150",
                on ? "w-6 bg-accent" : "w-3 bg-text/30 group-hover:w-5 group-hover:bg-text/60",
              )}
            />
          </a>
        );
      })}
    </nav>
  );
}
