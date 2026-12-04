"use client";

import { useCallback, useState } from "react";
import { cn } from "@/lib/cn";
import { isLivePage, isVideo } from "@/lib/inline-media";
import { WorkMedia, type WorkMediaItem } from "./WorkMedia";
import { InlineCode, plainCaption } from "@/components/article/InlineCode";

/** The small picture for a thumbnail button: a clip or live page shows its poster. */
export const thumbOf = (m: WorkMediaItem) =>
  isVideo(m.src) || isLivePage(m.src) ? m.poster : m.src;

/**
 * The screens at the foot of a case study, one large at a time.
 *
 * Unlike the carousels in the body, it never moves on by itself: the reader
 * steps through with the arrow buttons, the thumbnails or the arrow keys.
 * The frame takes the shape of the screen on show, so there is no empty band
 * under a short one; the others wait behind it, faded out.
 */
export function GalleryViewer({
  items,
  label = "Screens",
}: {
  items: WorkMediaItem[];
  label?: string;
}) {
  const n = items.length;
  const [index, setIndex] = useState(0);
  const go = useCallback((i: number) => setIndex(((i % n) + n) % n), [n]);
  const current = items[index];

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") go(index + 1);
    else if (e.key === "ArrowLeft") go(index - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else return;
    e.preventDefault();
  };

  const arrow =
    "flex h-11 w-11 items-center justify-center border border-divider bg-bg/90 font-mono text-base text-text/80 transition-colors hover:border-text/50 hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link motion-reduce:transition-none";

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      <div className="relative">
        <div className="relative overflow-hidden border-y border-divider bg-bg md:border">
          {items.map((m, i) => {
            const on = i === index;
            return (
              <div
                key={m.src}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${n}`}
                aria-hidden={!on || undefined}
                className={cn(
                  "flex items-center justify-center transition-opacity duration-500 motion-reduce:transition-none",
                  on ? "relative opacity-100" : "invisible absolute inset-x-0 top-0 opacity-0",
                )}
              >
                <WorkMedia
                  item={m}
                  active={on}
                  expandable
                  className="h-auto max-h-[78vh] object-contain"
                />
              </div>
            );
          })}
        </div>

        {n > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous screen"
              onClick={() => go(index - 1)}
              className={cn(arrow, "absolute left-3 top-1/2 -translate-y-1/2")}
            >
              &lt;
            </button>
            <button
              type="button"
              aria-label="Next screen"
              onClick={() => go(index + 1)}
              className={cn(arrow, "absolute right-3 top-1/2 -translate-y-1/2")}
            >
              &gt;
            </button>
          </>
        )}
      </div>

      <p
        aria-live="polite"
        className="mt-3 text-sm text-text/70 max-md:px-5"
      >
        {n > 1 && (
          <span className="mr-2 font-mono text-xs text-text/50">
            {index + 1}/{n}
          </span>
        )}
        <InlineCode text={current.caption ?? current.alt} />
      </p>

      {n > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-2 max-md:px-5">
          {items.map((m, i) => {
            const thumb = thumbOf(m);
            return (
              <button
                key={m.src}
                type="button"
                aria-label={`Screen ${i + 1}: ${plainCaption(m.caption ?? m.alt)}`}
                aria-current={i === index ? "true" : undefined}
                onClick={() => go(i)}
                className={cn(
                  "h-14 w-24 shrink-0 overflow-hidden border-b-2 bg-bg transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link motion-reduce:transition-none",
                  i === index ? "border-text" : "border-transparent hover:border-divider",
                )}
              >
                {thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumb}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <span className="font-mono text-xs text-text/60">{i + 1}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
