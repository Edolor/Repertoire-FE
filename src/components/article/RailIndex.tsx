"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { FigureRef, Section } from "@/lib/article-outline";
import { cn } from "@/lib/cn";
import { prefersReducedMotion } from "@/lib/media";
import type { Fact } from "./FactsRail";
import { plainCaption } from "./InlineCode";
import { useScrollSpy } from "./useScrollSpy";
import { pad2, scrollToId } from "./scroll";

const jump = (id: string) => (e: MouseEvent<HTMLAnchorElement>) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  scrollToId(id, { root: e.currentTarget.closest("article") ?? document });
};

/** Figures listed before the rest fold behind "All figures". */
export const FIGURES_SHOWN = 6;

// With JavaScript off the toggle could never open the rest: list them all
// and drop the toggle.
const NO_SCRIPT = [".rail-figures li[hidden]{display:list-item!important}", ".rail-more{display:none!important}"].join(
  "",
);

/**
 * The left rail of a long piece: a numbered index of its H2s with the one
 * being read marked, then any facts (a case study's stack and links), then
 * its numbered figures, then the date. Sticky beside the body; scrolls on
 * its own if it outgrows the window.
 */
export function RailIndex({
  sections,
  figures = [],
  facts = [],
  dateLabel,
  date,
}: {
  sections: Section[];
  figures?: FigureRef[];
  facts?: Fact[];
  dateLabel?: string;
  date?: string;
}) {
  const active = useScrollSpy(sections.map((s) => s.id));
  const nav = useRef<HTMLElement>(null);
  const [allFigures, setAllFigures] = useState(false);

  // A rail taller than the window follows the reader: keep the active row
  // in view inside it.
  useEffect(() => {
    const box = nav.current;
    const row = box?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!box || !row || box.scrollHeight <= box.clientHeight) return;
    const top = row.offsetTop;
    if (top < box.scrollTop || top + row.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTo({
        top: Math.max(0, top - box.clientHeight / 3),
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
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
      {facts.length > 0 && (
        <dl className="rail-facts">
          {facts.map((f) => (
            <div key={f.label} className="fact">
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {figures.length >= 2 && (
        <>
          <p className="rail-head rail-head-figures">Figures</p>
          {figures.length > FIGURES_SHOWN && (
            <noscript dangerouslySetInnerHTML={{ __html: `<style>${NO_SCRIPT}</style>` }} />
          )}
          {/* Every figure is in the markup; the folded ones are only hidden. */}
          <ol id="rail-figures" className="rail-list rail-figures">
            {figures.map((f, i) => (
              <li key={f.id} hidden={!allFigures && i >= FIGURES_SHOWN}>
                <a
                  href={`#${f.id}`}
                  onClick={jump(f.id)}
                  className="rail-row rail-fig"
                  title={plainCaption(f.title)}
                >
                  <span className="rail-num">{f.label}</span>
                  <span className="rail-title">{plainCaption(f.title)}</span>
                </a>
              </li>
            ))}
          </ol>
          {figures.length > FIGURES_SHOWN && (
            <button
              type="button"
              className="rail-more"
              aria-expanded={allFigures}
              aria-controls="rail-figures"
              onClick={() => setAllFigures((v) => !v)}
            >
              {allFigures ? "Fewer figures" : `All figures (${figures.length})`}
            </button>
          )}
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
