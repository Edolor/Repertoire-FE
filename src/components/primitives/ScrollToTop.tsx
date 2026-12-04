"use client";

import { useEffect, useState } from "react";
import { getLenis, wakeLenis } from "@/lib/lenis";
import { cn } from "@/lib/cn";

/** Pixels scrolled before the button shows. */
export const SHOW_AFTER = 600;

/**
 * Back-to-top control. Appears after 600px of scrolling, glides to top via
 * Lenis when available, else native smooth scroll; instant under reduced-motion.
 * Rendered last in the layout so it is the last tab stop, and out of the tab
 * order while hidden.
 */
export function ScrollToTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setShow(window.scrollY > SHOW_AFTER);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const toTop = () => {
    // The button hides itself at the top. Move focus to the start of the
    // content first so it is never left on a hidden control, and the next
    // Tab continues from the top of the page.
    const main = document.getElementById("main");
    if (main) {
      if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
      main.focus({ preventScroll: true });
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = getLenis();
    if (lenis && !reduced) {
      wakeLenis(); // revive the parked rAF so the animation has frames
      lenis.scrollTo(0, { duration: 1, force: true });
    } else {
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    }
  };

  return (
    <button
      type="button"
      onClick={toTop}
      aria-label="Scroll to top"
      title="Scroll to top"
      tabIndex={show ? undefined : -1}
      aria-hidden={show ? undefined : true}
      className={cn(
        "back-to-top fixed bottom-3 end-3 z-40 flex h-8 w-8 items-center justify-center border border-divider bg-bg font-mono text-sm text-text/70 transition-[opacity,transform,color,border-color] duration-300 hover:border-text/50 hover:text-text",
        show
          ? "translate-y-0 opacity-100"
          : "invisible pointer-events-none translate-y-2 opacity-0",
      )}
    >
      <span aria-hidden>↑</span>
    </button>
  );
}
