"use client";

import { useEffect, useState } from "react";

/** How far below the top of the window a heading counts as "reached". */
export const SPY_LINE = 128;

/**
 * The section being read: the last heading whose top has passed SPY_LINE,
 * or the last section once the page can scroll no further. Null above the
 * first heading. Reads positions on scroll (rAF-throttled), which Lenis
 * drives too, since it moves the real window scroll.
 */
export function useScrollSpy(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(" ");

  useEffect(() => {
    const els = key
      .split(" ")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!els.length) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      let current: string | null = null;
      for (const el of els) {
        if (el.getBoundingClientRect().top - SPY_LINE <= 0) current = el.id;
        else break;
      }
      const doc = document.documentElement;
      const atEnd = window.innerHeight + window.scrollY >= doc.scrollHeight - 2;
      if (atEnd && current) current = els[els.length - 1].id;
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [key]);

  return active;
}
