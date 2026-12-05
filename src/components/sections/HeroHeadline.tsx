"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const ENDINGS = ["production.", "evaluation.", "an attack."];
const INTERVAL = 3200;

/**
 * The hero <h1>. Screen readers and crawlers get the plain sentence; the
 * visual copy swaps its last word between a few endings. Every ending sits
 * invisibly in the same grid cell, so the line never reflows.
 */
export function HeroHeadline({ text }: { text: string }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLHeadingElement>(null);
  const [tick, setTick] = useState(0);

  // The sentence's own last word leads the cycle, so the static state reads
  // exactly like the real heading.
  const cut = text.lastIndexOf(" in ") + 4;
  const lead = cut > 3 ? text.slice(0, cut) : text;
  const own = cut > 3 ? text.slice(cut) : "";
  const endings = own ? [own, ...ENDINGS.filter((e) => e !== own)] : [];

  useEffect(() => {
    if (reduced || endings.length < 2) {
      setTick(0);
      return;
    }
    const el = ref.current;
    let timer = 0;
    let visible = true;
    const start = () => {
      if (!timer)
        timer = window.setInterval(() => setTick((t) => t + 1), INTERVAL);
    };
    const stop = () => {
      window.clearInterval(timer);
      timer = 0;
    };
    // Only cycle while the heading is on screen and the tab is in front.
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !document.hidden) start();
      else stop();
    });
    const onVis = () => (document.hidden || !visible ? stop() : start());
    if (el) io.observe(el);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [reduced, endings.length]);

  const words = lead.trim().split(" ");
  const current = endings.length ? endings[tick % endings.length] : "";
  const previous = tick > 0 ? endings[(tick - 1) % endings.length] : null;

  return (
    <h1 ref={ref} id="hero-heading" className="t-display mt-3 text-text">
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((w, i) => (
          <Fragment key={i}>
            {i > 0 && " "}
            <span className="hero-word">
              <span style={{ animationDelay: `${0.12 + i * 0.028}s` }}>
                {w}
              </span>
            </span>
          </Fragment>
        ))}
        {current && (
          <>
            {" "}
            <span className="hero-word">
              <span
                style={{ animationDelay: `${0.12 + words.length * 0.028}s` }}
              >
                <span className="inline-grid">
                  {/* Width reservation: every ending, invisible, same cell. */}
                  {endings.map((e) => (
                    <span
                      key={e}
                      className="invisible whitespace-nowrap [grid-area:1/1]"
                    >
                      {e}
                    </span>
                  ))}
                  {previous && (
                    <span
                      key={`out-${tick}`}
                      className="rot-out whitespace-nowrap [grid-area:1/1]"
                    >
                      {previous}
                    </span>
                  )}
                  <span
                    key={`in-${tick}`}
                    className="whitespace-nowrap [grid-area:1/1]"
                  >
                    {tick === 0
                      ? current
                      : Array.from(current).map((ch, i) => (
                          <span
                            key={i}
                            className="rot-letter"
                            style={{ animationDelay: `${0.12 + i * 0.012}s` }}
                          >
                            {ch === " " ? "\u00a0" : ch}
                          </span>
                        ))}
                  </span>
                </span>
              </span>
            </span>
          </>
        )}
      </span>
    </h1>
  );
}
