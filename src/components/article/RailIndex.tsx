"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import type { FigureRef, Section } from "@/lib/article-outline";
import { cn } from "@/lib/cn";
import { useScrollSpy } from "./useScrollSpy";
import { pad2, scrollToId } from "./scroll";

const jump = (id: string) => (e: MouseEvent<HTMLAnchorElement>) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  scrollToId(id);
};

/**
 * The left rail of a long piece: a numbered index of its H2s with the one
 * being read marked, then its numbered figures, then the date. Sticky beside
 * the body; scrolls on its own if it outgrows the window.
 */
export function RailIndex({
  sections,
  figures = [],
  dateLabel,
  date,
}: {
  sections: Section[];
  figures?: FigureRef[];
  dateLabel?: string;
  date?: string;
}) {
  const active = useScrollSpy(sections.map((s) => s.id));
  const nav = useRef<HTMLElement>(null);

  // A rail taller than the window follows the reader: keep the active row
  // in view inside it.
  useEffect(() => {
    const box = nav.current;
    const row = box?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!box || !row || box.scrollHeight <= box.clientHeight) return;
    const top = row.offsetTop;
    if (top < box.scrollTop || top + row.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTo({ top: Math.max(0, top - box.clientHeight / 3), behavior: "smooth" });
    }
  }, [active]);

  return (
    <nav ref={nav} aria-label="On this page" className="rail-index" data-lenis-prevent>
      <p className="rail-head">On this page</p>
      <ol className="rail-list">
        {sections.map((s, i) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              onClick={jump(s.id)}
              aria-current={active === s.id ? "location" : undefined}
              className={cn("rail-row", active === s.id && "is-active")}
            >
              <span className="rail-num">{pad2(i + 1)}</span>
              <span className="rail-title">{s.title}</span>
            </a>
          </li>
        ))}
      </ol>
      {figures.length >= 2 && (
        <>
          <p className="rail-head rail-head-figures">Figures</p>
          <ol className="rail-list rail-figures">
            {figures.map((f) => (
              <li key={f.id}>
                <a href={`#${f.id}`} onClick={jump(f.id)} className="rail-row rail-fig">
                  <span className="rail-num">{f.label}</span>
                  <span className="rail-title">{f.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </>
      )}
      {date && (
        <p className="rail-date">
          {dateLabel} {date}
        </p>
      )}
    </nav>
  );
}
