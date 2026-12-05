"use client";

import { useEffect, useState } from "react";
import { getLenis, wakeLenis } from "@/lib/lenis";
import { cn } from "@/lib/cn";

/** Pixels scrolled before the button shows. */
export const SHOW_AFTER = 600;

/**
 * Back-to-top control. Appears after 600px of scrolling, glides to top via
 * Lenis when available, else native smooth scroll; instant under reduced-motion.
 * Stacks 12px above the assistant launcher on the same right edge, drops to
 * the corner where there is no launcher, and steps aside while the assistant
 * panel is open (globals.css). Not shown on phones, which keep at most one
 * floating control.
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
        "back-to-top fixed bottom-[calc(max(1.25rem,env(safe-area-inset-bottom))+3.5rem)] right-6 z-40 hidden h-11 w-11 items-center justify-center rounded-[2px] border border-text/20 bg-bg font-mono text-sm text-text/70 transition-[opacity,transform,color,border-color,visibility] duration-150 ease-[cubic-bezier(.4,0,.2,1)] hover:border-text/40 hover:text-text motion-reduce:transition-none sm:flex",
        show
          ? "translate-y-0 opacity-100"
          : "invisible pointer-events-none translate-y-2 opacity-0",
      )}
    >
      <span aria-hidden>↑</span>
    </button>
  );
}
