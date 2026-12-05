"use client";

import { useEffect, useRef } from "react";

/**
 * The name set huge at the foot of the page, cropped to its top and faint.
 * A second copy shows through a soft circle that follows the pointer
 * anywhere over the footer.
 */
export function FooterName({ name }: { name: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const footer = el?.closest("footer");
    if (!el || !footer) return;
    let raf = 0;
    let x = 0;
    let y = 0;
    const paint = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${x - r.left}px`);
      el.style.setProperty("--my", `${y - r.top}px`);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const onLeave = () => {
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
    };
    footer.addEventListener("pointermove", onMove);
    footer.addEventListener("pointerleave", onLeave);
    return () => {
      footer.removeEventListener("pointermove", onMove);
      footer.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    // From sm up the band is at least as tall as the floating stack in the
    // corner (launcher and back-to-top), so they never sit on the footer
    // links at the end of the page.
    <div className="mx-auto max-w-content px-gutter pb-4 [container-type:inline-size] sm:min-h-[8.5rem]">
      <div
        ref={ref}
        aria-hidden
        className="footer-name pointer-events-none relative select-none overflow-hidden whitespace-nowrap font-light leading-none tracking-[-0.04em]"
        // Sized off the column width so the name runs edge to edge of it
        // (the set name is about 9.8em wide), capped on wide screens.
        style={{ fontSize: "clamp(2rem, 10.2cqw, 6.5rem)" }}
      >
        {/* Pulled left by the side bearing so the A's ink sits on the column edge. */}
        <span className="-ml-[0.1em] block pb-[0.12em] opacity-[0.06]">{name}</span>
        <span className="footer-name-spot absolute inset-x-0 top-0 -ml-[0.1em] block opacity-[0.18]">
          {name}
        </span>
      </div>
    </div>
  );
}
