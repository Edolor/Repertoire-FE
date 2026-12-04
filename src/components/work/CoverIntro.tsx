"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { prefersReducedMotion } from "@/lib/media";
import { WorkMedia, type WorkMediaItem } from "./WorkMedia";

export type CoverIntroData = {
  title?: string;
  stats: { value: string; label: string }[];
};

/** How long the numbers stay up once the cover is on screen. */
export const HOLD_MS = 2200;
/** The card lifting off the clip. */
export const REVEAL_MS = 900;
/** The card coming back down on Replay, before the hold starts again. */
export const CLOSE_MS = 450;

// A gentle ease-out (quad): no snap at the start, settles without overshoot.
const EASE = "cubic-bezier(0.25, 0.46, 0.45, 0.94)";

// Card padding and stat gutter, in cqw of the frame.
const PAD = 5;
const GUTTER = 3;

const SM_COLS: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-4",
};

/**
 * One size for every figure on the card, the largest that keeps the longest
 * value on one line in its column. Bold KoHo figures run about half an em
 * wide; the extra bit is headroom.
 */
function figureSize(longest: number, cols: number) {
  const column = (100 - 2 * PAD - (cols - 1) * GUTTER) / cols;
  const cqw = Math.min(column / (longest * 0.54), 9);
  return `clamp(1.15rem, ${cqw.toFixed(2)}cqw, 4.75rem)`;
}

type Phase = "card" | "opening" | "open";

/**
 * A flagship cover that opens on its numbers. The card sits in the media's
 * own box, holds once the cover is on screen, then lifts off and the clip
 * starts. Under reduced motion the card stays put above a still poster.
 */
export function CoverIntro({
  item,
  intro,
  frameClassName,
}: {
  item: WorkMediaItem;
  intro: CoverIntroData;
  frameClassName?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("card");
  const [inView, setInView] = useState(false);
  // Read after mount so the server and first client render match. Layout for
  // reduced motion comes from motion-reduce classes, so nothing jumps.
  const [reduced, setReduced] = useState(false);
  const holdFor = useRef(HOLD_MS);

  useEffect(() => setReduced(prefersReducedMotion()), []);

  useEffect(() => {
    const el = frame.current;
    if (!el || prefersReducedMotion()) return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduced) return;
    if (phase === "opening") {
      const t = setTimeout(() => setPhase("open"), REVEAL_MS);
      return () => clearTimeout(t);
    }
    // Scrolling away mid-hold starts the hold over next time.
    if (phase === "card" && inView) {
      const t = setTimeout(() => setPhase("opening"), holdFor.current);
      return () => clearTimeout(t);
    }
  }, [phase, inView, reduced]);

  const shown = phase === "card";
  const longest = Math.max(...intro.stats.map((s) => s.value.length));
  const sizes = {
    "--fig-narrow": figureSize(longest, 2),
    "--fig-wide": figureSize(longest, intro.stats.length),
  } as CSSProperties;
  const slide = `transform ${shown ? CLOSE_MS : REVEAL_MS}ms ${EASE}`;

  return (
    <>
      <div
        ref={frame}
        className={cn("relative [container-type:inline-size]", frameClassName)}
      >
        {/* The sheet slides up while its contents slide down by nearly as
            much, so the type barely moves and the bottom edge wipes up the
            frame with a hairline riding it. Both are transforms on one
            curve, so they never drift apart. */}
        <div
          data-phase={phase}
          className={cn(
            "absolute inset-0 z-10 overflow-hidden",
            "motion-reduce:static motion-reduce:border-b motion-reduce:border-divider",
            !shown && "pointer-events-none",
          )}
          style={{
            transform: shown ? "none" : "translateY(-100%)",
            transition: slide,
          }}
        >
          <div
            className="flex h-full flex-col bg-bg text-text"
            style={{
              padding: `${PAD}cqw`,
              transform: shown ? "none" : "translateY(95%)",
              transition: slide,
            }}
          >
            <p className="border-b border-text/20 pb-[1.4cqw] font-mono text-[clamp(10px,1.1cqw,12px)] uppercase tracking-widest text-text/55">
              At a glance
            </p>
            {intro.title && (
              <p className="mt-[3cqw] max-w-[20ch] text-[clamp(1.1rem,4.6cqw,3.4rem)] [text-wrap:balance] font-bold leading-[1.04] tracking-[-0.015em]">
                {intro.title}
              </p>
            )}
            <ul
              role="list"
              aria-label="Key figures"
              className={cn(
                "mt-auto grid grid-cols-2 pt-[4cqw]",
                SM_COLS[intro.stats.length],
              )}
              style={{ columnGap: `${GUTTER}cqw`, rowGap: `${GUTTER}cqw`, ...sizes }}
            >
              {intro.stats.map((s) => (
                <li
                  key={s.label}
                  className="border-t border-text/25 pt-[1.4cqw]"
                >
                  <span className="block whitespace-nowrap font-bold leading-none tracking-[-0.02em] tabular-nums [font-size:var(--fig-narrow)] sm:[font-size:var(--fig-wide)]">
                    {s.value}
                  </span>{" "}
                  <span className="mt-[1cqw] block font-mono [text-wrap:balance] text-[clamp(10px,1.2cqw,13px)] leading-snug text-text/60">
                    {s.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-accent motion-reduce:hidden"
            style={{
              opacity: phase === "opening" ? 1 : 0,
              transition: "opacity 200ms linear",
            }}
          />
        </div>
        <WorkMedia
          item={item}
          eager
          live
          expandable
          active={reduced || phase === "open"}
          className="h-auto object-contain"
        />
      </div>
      {/* Floats so the caption that follows wraps round it. */}
      <button
        type="button"
        onClick={() => {
          if (shown) {
            setPhase("opening");
          } else {
            holdFor.current = HOLD_MS + CLOSE_MS;
            setPhase("card");
          }
        }}
        className="float-right ml-4 mr-5 mt-2 font-mono text-xs text-text/55 hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link motion-reduce:hidden sm:mr-0"
      >
        {phase === "open" ? "Replay intro" : "Skip intro"}
      </button>
    </>
  );
}
