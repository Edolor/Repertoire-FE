"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { isVideo } from "@/lib/inline-media";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { WorkMedia, type WorkMediaItem } from "./WorkMedia";
import { InlineCode, plainCaption } from "@/components/article/InlineCode";

/** How long a still or live slide stays up before the next one. */
export const SLIDE_MS = 5500;
// A clip normally moves on when it ends. This is the backstop in case it
// never loads.
const CLIP_BACKSTOP_MS = 45000;

/**
 * Several media items shown one at a time, each with its own step caption.
 *
 * Moves on by itself, slowly: stills after SLIDE_MS, clips when they finish.
 * It holds still while hovered, while focus is inside, while off screen,
 * while a clip is open full screen, after the reader presses Pause, and
 * always under reduced motion.
 */
export function MediaCarousel({
  items,
  label,
  interval = SLIDE_MS,
}: {
  items: WorkMediaItem[];
  label: string;
  interval?: number;
}) {
  const n = items.length;
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const reduced = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const id = useId();

  const held =
    hovered || focused || !onScreen || stopped || reduced || fullscreen;
  const current = items[index];
  const clip = isVideo(current.src);

  const go = useCallback((i: number) => setIndex(((i % n) + n) % n), [n]);
  const next = useCallback(() => setIndex((i) => (i + 1) % n), [n]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (held) return;
    const t = setTimeout(next, clip ? CLIP_BACKSTOP_MS : interval);
    return () => clearTimeout(t);
  }, [held, index, clip, interval, next]);

  const onClipEnd = (video: HTMLVideoElement) => {
    // While held, the clip just plays again in place.
    if (held) video.play().catch(() => {});
    else next();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") go(index + 1);
    else if (e.key === "ArrowLeft") go(index - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else return;
    e.preventDefault();
  };

  const control =
    "min-h-8 min-w-8 border px-2 font-mono text-xs transition-colors hover:border-text/40 hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link motion-reduce:transition-none";

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          setFocused(false);
      }}
      onKeyDown={onKeyDown}
    >
      <div className="grid overflow-hidden border-y border-divider bg-bg md:border">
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
                "col-start-1 row-start-1 transition-opacity duration-700 motion-reduce:transition-none",
                on ? "opacity-100" : "invisible opacity-0",
              )}
            >
              <WorkMedia
                item={m}
                live
                active={on}
                loop={false}
                onEnded={onClipEnd}
                expandable
                onFullscreen={setFullscreen}
                className="h-auto"
              />
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between max-md:px-5">
        <p
          id={`${id}-caption`}
          aria-live={held ? "polite" : "off"}
          className="text-sm text-text/70 sm:pr-4"
        >
          <span className="mr-2 font-mono text-xs text-text/70">
            {index + 1}/{n}
          </span>
          <InlineCode text={current.caption ?? current.alt} />
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous step"
            onClick={() => go(index - 1)}
            className={cn(control, "border-divider text-text/70")}
          >
            &lt;
          </button>
          {items.map((m, i) => (
            <button
              key={m.src}
              type="button"
              aria-label={`Step ${i + 1}: ${plainCaption(m.caption ?? m.alt)}`}
              aria-current={i === index ? "step" : undefined}
              onClick={() => go(i)}
              className={cn(
                control,
                i === index
                  ? "border-text/60 text-text"
                  : "border-divider text-text/70",
              )}
            >
              {i + 1}
            </button>
          ))}
          <button
            type="button"
            aria-label="Next step"
            onClick={() => go(index + 1)}
            className={cn(control, "border-divider text-text/70")}
          >
            &gt;
          </button>
          {!reduced && (
            <button
              type="button"
              onClick={() => setStopped((s) => !s)}
              className={cn(control, "ml-1 border-divider text-text/70")}
            >
              {stopped ? "Play" : "Pause"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
