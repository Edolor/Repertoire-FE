"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { prefersReducedMotion } from "@/lib/media";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { WorkMedia, type WorkMediaItem } from "./WorkMedia";

export type CoverIntroData = {
  title?: string;
  stats: { value: string; label: string }[];
};

/** How long the numbers stay up once the cover is on screen. */
export const HOLD_MS = 1600;
/** The clip wiping up over the card. */
export const REVEAL_MS = 900;
/** The clip wiping back down on Replay, before the hold starts again. */
export const CLOSE_MS = 450;

// A gentle ease-out (quad): no snap at the start, settles without overshoot.
const EASE = "cubic-bezier(0.25, 0.46, 0.45, 0.94)";

// Stat gutter, in cqw of the frame.
const GUTTER = 3;

const SM_COLS: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
};

/**
 * One size for every figure on the card, the largest that keeps the longest
 * value on one line in its column, capped so the figures never outweigh the
 * page title below. Bold KoHo figures run about half an em wide; the extra
 * bit is headroom.
 */
function figureSize(longest: number, cols: number) {
  const column = (100 - 10 - (cols - 1) * GUTTER) / cols;
  const cqw = Math.min(column / (longest * 0.54), 9);
  return `clamp(1.15rem, ${cqw.toFixed(2)}cqw, 3rem)`;
}

// With JavaScript off nothing would ever open the clip, so lay the cover out
// as under reduced motion: the card on top, the clip whole below it.
const NO_SCRIPT = [
  ".cover-intro{display:block!important;min-height:0!important}",
  ".cover-intro-card{position:static!important}",
  ".cover-intro-media{position:relative!important;clip-path:none!important}",
  ".cover-intro-toggle{display:none}",
].join("");

// "closing" is the wipe back down after Replay: the clip keeps running until
// it is covered, so it never jumps to its first frame in view.
type Phase = "card" | "opening" | "open" | "closing";

/**
 * A flagship cover that opens on its numbers. The card fills the cover's
 * frame, holds once the cover is on screen, then the clip wipes up over it
 * (a clip-path on the clip alone; the card never moves) and starts. Card
 * and clip share one grid cell, so the frame is as tall as the taller of the
 * two. From 768px it is min(440px, 52vh) unless the card needs more, so the
 * page title shows in the first screen. Under reduced motion the card stays
 * above a still poster.
 */
export function CoverIntro({
  item,
  intro,
  caption,
  frameClassName,
}: {
  item: WorkMediaItem;
  intro: CoverIntroData;
  caption?: ReactNode;
  frameClassName?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("card");
  const [inView, setInView] = useState(false);
  // Read after mount so the server and first client render match, and kept
  // live: a change mid-page is followed at once. Layout for reduced motion
  // comes from motion-reduce classes, so nothing jumps.
  const reduced = useReducedMotion();

  // Under reduced motion the card sits still above the clip. Coming back to
  // full motion starts from the card, with a fresh hold once it is in view.
  useEffect(() => {
    if (!reduced) return;
    setPhase("card");
    setInView(false);
  }, [reduced]);

  useEffect(() => {
    const el = frame.current;
    // The hook reports after the first commit; ask directly until it has.
    if (!el || reduced || prefersReducedMotion()) return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  useEffect(() => {
    if (reduced) return;
    if (phase === "opening") {
      const t = setTimeout(() => setPhase("open"), REVEAL_MS);
      return () => clearTimeout(t);
    }
    if (phase === "closing") {
      const t = setTimeout(() => setPhase("card"), CLOSE_MS);
      return () => clearTimeout(t);
    }
    // Scrolling away mid-hold starts the hold over next time.
    if (phase === "card" && inView) {
      const t = setTimeout(() => setPhase("opening"), HOLD_MS);
      return () => clearTimeout(t);
    }
  }, [phase, inView, reduced]);

  const shown = phase === "card" || phase === "closing";
  const hidden = shown && !reduced;

  // While the card covers it, the clip's controls and Full screen button must
  // not take focus or taps. Set here rather than in the markup, so with no
  // JavaScript the clip stays reachable. (React 18 has no inert prop.)
  useEffect(() => {
    const el = media.current;
    if (!el) return;
    el.toggleAttribute("inert", hidden);
    if (hidden) el.setAttribute("aria-hidden", "true");
    else el.removeAttribute("aria-hidden");
  }, [hidden]);
  const longest = Math.max(...intro.stats.map((s) => s.value.length));
  // Four stats in one row leave the card mostly empty above them, so four
  // are set as two rows of two, which fills the frame at a larger size.
  const cols = intro.stats.length === 4 ? 2 : intro.stats.length;
  const sizes = {
    "--fig-narrow": figureSize(longest, 2),
    "--fig-wide": figureSize(longest, cols),
  } as CSSProperties;

  return (
    <>
      <noscript dangerouslySetInnerHTML={{ __html: `<style>${NO_SCRIPT}</style>` }} />
      <div ref={frame} className={cn("cover-intro relative [container-type:inline-size]", frameClassName)}>
        <div
          data-phase={phase}
          aria-hidden={phase === "open" || undefined}
          className="cover-intro-card flex flex-col bg-bg px-5 py-4 text-text sm:p-6"
        >
          <p className="t-label border-b border-text/20 pb-2">
            At a glance
          </p>
          {/* The frame keeps its minimum height for the clip, so any spare
              room goes above the figures; they sit on the card's foot. */}
          <div className="mt-auto pt-6">
            {intro.title && (
              <p className="text-[15px] font-semibold leading-5 text-text/80 sm:text-base">{intro.title}</p>
            )}
            <ul
              role="list"
              aria-label="Key figures"
              className={cn("grid grid-cols-2", intro.title && "mt-6", SM_COLS[cols])}
              style={{ columnGap: `${GUTTER}cqw`, rowGap: `${GUTTER}cqw`, ...sizes }}
            >
              {intro.stats.map((s) => (
                <li key={s.label} className="border-t border-text/25 pt-2">
                  <span className="block whitespace-nowrap font-bold leading-none tracking-[-0.02em] tabular-nums [font-size:var(--fig-narrow)] sm:[font-size:var(--fig-wide)]">
                    {s.value}
                  </span>{" "}
                  <span className="mt-1.5 block font-mono text-[11px] leading-snug text-text/70 [text-wrap:balance] sm:text-xs">
                    {s.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {/* The clip sits over the card and is uncovered from the bottom up.
            Only its clip changes, so nothing slides or half-covers the card. */}
        <div
          ref={media}
          data-reveal={shown ? "hidden" : "shown"}
          className="cover-intro-media z-10"
          style={
            reduced
              ? undefined
              : {
                  clipPath: shown ? "inset(100% 0 0 0)" : "inset(0 0 0 0)",
                  transition: `clip-path ${shown ? CLOSE_MS : REVEAL_MS}ms ${EASE}`,
                }
          }
        >
          <WorkMedia
            item={item}
            eager
            live
            expandable
            active={reduced || phase === "open" || phase === "closing"}
            className="h-auto object-contain md:h-full md:w-full"
          />
        </div>
      </div>
      <div className="cover-intro-row">
        {caption && <figcaption className="work-cover-caption">{caption}</figcaption>}
        <button
          type="button"
          onClick={() => {
            // Skip only ever moves forward: mid-wipe, either way, it goes
            // straight to the running clip.
            if (phase === "card") setPhase("opening");
            else if (phase === "open") setPhase("closing");
            else setPhase("open");
          }}
          className="cover-intro-toggle hit font-mono text-xs text-text/70 transition-colors duration-150 hover:text-text motion-reduce:hidden"
        >
          {phase === "open" ? "Replay intro" : "Skip intro"}
        </button>
      </div>
    </>
  );
}
