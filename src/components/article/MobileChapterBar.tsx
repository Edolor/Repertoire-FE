"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Section } from "@/lib/article-outline";
import { cn } from "@/lib/cn";
import { useScrollSpy } from "./useScrollSpy";
import { pad2, scrollToId } from "./scroll";

// With JavaScript off the button can do nothing, so the bar stops sticking
// and the section list is set out in full under it.
const NO_SCRIPT = [
  ".chapter-bar{position:static!important}",
  ".chapter-bar-button{display:none!important}",
  ".chapter-sheet[hidden]{display:block!important;position:static!important;max-height:none!important}",
].join("");

/**
 * Below 1280px a long piece gets a slim bar under the site header: the
 * section being read, and a button that drops the full index down as a
 * sheet. Opening it moves focus to the current section's link. Escape, a
 * click outside, choosing a section or widening to the rail closes it.
 */
export function MobileChapterBar({ sections }: { sections: Section[] }) {
  const active = useScrollSpy(sections.map((s) => s.id));
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const sheetId = useId();
  const index = sections.findIndex((s) => s.id === active);
  const current = index >= 0 ? sections[index] : null;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        // The bar sticks inside the page's scroll padding, so a plain focus()
        // counts it as covered and scrolls the page up to "reveal" it.
        button.current?.focus({ preventScroll: true });
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    // From 1280px the bar is hidden and the rail takes over.
    const wide = window.matchMedia("(min-width: 1280px)");
    const onWide = () => {
      if (wide.matches) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    wide.addEventListener("change", onWide);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const nav = sheet.current;
    const link = nav?.querySelector<HTMLElement>("a[aria-current]") ?? nav?.querySelector<HTMLElement>("a");
    if (!nav || !link) return;
    // Scroll the sheet, never the page: a page scroll here would also leave
    // the smooth scroller a step behind for the jump that follows.
    link.focus({ preventScroll: true });
    const [box, row] = [nav.getBoundingClientRect(), link.getBoundingClientRect()];
    if (row.top < box.top || row.bottom > box.bottom) nav.scrollTop += row.top - box.top - (box.height - row.height) / 2;
  }, [open]);

  return (
    <div ref={root} className="chapter-bar">
      <noscript dangerouslySetInnerHTML={{ __html: `<style>${NO_SCRIPT}</style>` }} />
      <button
        ref={button}
        type="button"
        className={cn("chapter-bar-button", current && "has-current")}
        aria-expanded={open}
        aria-controls={sheetId}
        // A press would focus the button the browser's way, which scrolls the
        // page (see Escape above); it takes focus here instead, in place.
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          button.current?.focus({ preventScroll: true });
          setOpen((o) => !o);
        }}
      >
        <span className="chapter-bar-num">{current ? pad2(index + 1) : "00"}</span>
        <span className="chapter-bar-title">{current ? current.title : "On this page"}</span>
        <ChevronDown aria-hidden className={cn("chapter-bar-chevron", open && "is-open")} size={16} strokeWidth={1.5} />
        <span className="sr-only">{open ? "Close the section list" : "Open the section list"}</span>
      </button>
      <nav ref={sheet} id={sheetId} aria-label="On this page" className="chapter-sheet" hidden={!open} data-lenis-prevent>
        <ol>
          {sections.map((s, i) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                aria-current={s.id === active ? "location" : undefined}
                className={cn("rail-row", s.id === active && "is-active")}
                onClick={(e) => {
                  // As on the rail: a modified click opens the link as the browser would.
                  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  setOpen(false);
                  scrollToId(s.id, { root: e.currentTarget.closest("article") ?? document });
                }}
              >
                <span className="rail-num">{pad2(i + 1)}</span>
                <span className="rail-title">{s.title}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
