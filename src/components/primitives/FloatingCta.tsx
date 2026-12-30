"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { RollText } from "./RollText";

/**
 * Home-only "Get in touch" button. Shows once the hero has scrolled away and
 * steps aside again when the contact section or the footer is on screen, and
 * while the work cards fill the bottom of the window, where it would sit on
 * their covers and focus rings.
 */
export function FloatingCta() {
  const [show, setShow] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("hero");
    const contact = document.getElementById("contact");
    const footer = document.querySelector("footer");
    const work = document.getElementById("selected-work");
    const seen = new Map<Element, boolean>();
    const update = (entries: IntersectionObserverEntry[]) => {
      for (const e of entries) seen.set(e.target, e.isIntersecting);
      const heroGone = hero ? seen.get(hero) === false : true;
      const blocked =
        (contact && seen.get(contact)) ||
        (footer && seen.get(footer)) ||
        (work && seen.get(work));
      setShow(heroGone && !blocked);
    };
    const io = new IntersectionObserver(update);
    for (const el of [hero, contact, footer]) if (el) io.observe(el);
    // Only the bottom 30% of the window counts for the work cards.
    const low = new IntersectionObserver(update, { rootMargin: "-70% 0px 0px 0px" });
    if (work) low.observe(work);
    setMounted(true);
    return () => {
      io.disconnect();
      low.disconnect();
    };
  }, []);

  // Portaled to <body>: the page transition leaves a transform on the
  // content wrapper, which would pin a fixed child to the page instead.
  if (!mounted) return null;
  return createPortal(
    <a
      href="#contact"
      data-umami-event="get-in-touch"
      data-umami-event-place="floating"
      tabIndex={show ? undefined : -1}
      aria-hidden={show ? undefined : true}
      className={cn(
        // Same corners and border as the assistant launcher. Phones skip it: the
        // launcher is their one floating control.
        "roll-host fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-30 mx-auto hidden h-11 w-fit items-center gap-2.5 rounded-[2px] border border-text bg-text px-5 font-mono text-[12px] font-medium uppercase tracking-[0.08em] text-bg transition-[opacity,transform,visibility] duration-300 ease-[cubic-bezier(.4,0,.2,1)] motion-reduce:transition-none sm:inline-flex",
        show
          ? "visible translate-y-0 opacity-100"
          : "invisible pointer-events-none translate-y-3 opacity-0 motion-reduce:translate-y-0",
      )}
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
      <RollText>Get in touch</RollText>
    </a>,
    document.body,
  );
}
