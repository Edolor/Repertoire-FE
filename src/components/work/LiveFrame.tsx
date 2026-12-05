"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { prefersReducedMotion } from "@/lib/media";
import type { WorkMediaItem } from "./WorkMedia";

// Below this width the embedded page gets a link instead of a frame.
const MIN_FRAME_WIDTH = 560;

/**
 * A same-origin page from public/live/ running in a sandboxed iframe.
 *
 * The iframe is only created once the box gets near the viewport, and the
 * poster sits on top until the page reports it has loaded. Under reduced
 * motion the poster stays, with a button to start the page by hand. On a
 * narrow screen the page would be too cramped to use, so the poster links to
 * it instead.
 */
export function LiveFrame({
  item,
  active = true,
}: {
  item: WorkMediaItem;
  active?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [started, setStarted] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [narrow, setNarrow] = useState(false);

  // Width is watched, not read once: a phone turned sideways or a window
  // resized across the line swaps between the link and the frame.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setNarrow(el.clientWidth < MIN_FRAME_WIDTH);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el || narrow) return;
    if (prefersReducedMotion()) {
      setReduced(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [narrow]);

  // Once mounted it stays, so flipping back to this slide does not restart it.
  const mount = started || (near && active);
  useEffect(() => {
    if (near && active) setStarted(true);
  }, [near, active]);

  return (
    <div
      ref={box}
      className="relative w-full overflow-hidden bg-bg"
      style={{ aspectRatio: item.aspect ?? "16/10" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.poster}
        alt={loaded ? "" : item.alt}
        aria-hidden={loaded || undefined}
        className={cn(
          "absolute inset-0 h-full w-full object-cover object-top",
          loaded && "invisible",
        )}
        loading="lazy"
        decoding="async"
      />
      {mount && !narrow && (
        <iframe
          src={item.src}
          title={item.alt}
          sandbox="allow-scripts"
          loading="lazy"
          onLoad={() => setLoaded(true)}
          className={cn(
            "absolute inset-0 h-full w-full border-0 transition-opacity duration-500 motion-reduce:transition-none",
            loaded ? "opacity-100" : "opacity-0",
          )}
        />
      )}
      {narrow && (
        <a
          href={item.src}
          target="_blank"
          rel="noopener"
          className="hit absolute bottom-3 left-3 border border-divider bg-bg/90 px-3 py-1.5 font-mono text-xs text-link hover:border-text/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-link"
        >
          Open the live page &gt;
        </a>
      )}
      {reduced && !mount && !narrow && (
        <button
          type="button"
          onClick={() => setStarted(true)}
          className="absolute bottom-3 left-3 border border-divider bg-bg/90 px-3 py-1.5 font-mono text-xs text-text/85 hover:border-text/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-link"
        >
          Run the live page
        </button>
      )}
    </div>
  );
}
