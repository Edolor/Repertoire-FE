"use client";

import { useEffect, useRef } from "react";

const STATEMENT =
  "Agents are easy to demo and hard to trust. I build the evaluation, permissions and tracing that close that gap.";

/**
 * One sentence, set large. Each word brightens in reading order as the band
 * moves up through the viewport. Unnumbered and left out of the section rail.
 */
export function StatementBand() {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = STATEMENT.split(" ");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const spans = Array.from(
      el.querySelectorAll<HTMLElement>(".statement-word"),
    );
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      spans.forEach((s) => (s.style.opacity = "1"));
      return;
    }

    let raf = 0;
    const paint = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the band's top enters the lower fifth of the screen, 1 once
      // its bottom has climbed past the middle.
      const span = r.height + vh * 0.3;
      const p = Math.min(1, Math.max(0, (vh * 0.8 - r.top) / span));
      const lit = p * spans.length;
      spans.forEach((s, i) => {
        const t = Math.min(1, Math.max(0, lit - i));
        s.style.opacity = (0.45 + 0.55 * t).toFixed(3);
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    // Only listen while the band is near the screen.
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          window.addEventListener("scroll", onScroll, { passive: true });
          window.addEventListener("resize", onScroll);
          onScroll();
        } else {
          window.removeEventListener("scroll", onScroll);
          window.removeEventListener("resize", onScroll);
          paint();
        }
      },
      { rootMargin: "20% 0px" },
    );
    io.observe(el);
    paint();
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-content px-gutter py-10 lg:py-12">
      <p
        ref={ref}
        className="t-h2 max-w-[28ch] text-balance text-text"
      >
        {words.map((w, i) => (
          <span key={i}>
            {i > 0 && " "}
            <span className="statement-word transition-opacity duration-150 ease-[cubic-bezier(.4,0,.2,1)]">
              {w}
            </span>
          </span>
        ))}
      </p>
    </div>
  );
}
