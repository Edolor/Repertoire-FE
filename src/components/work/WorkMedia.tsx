"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { isLivePage, isVideo } from "@/lib/inline-media";
import { prefersReducedMotion } from "@/lib/media";
import { LiveFrame } from "./LiveFrame";

export type WorkMediaItem = {
  src: string;
  alt: string;
  caption?: string;
  poster?: string;
  fit?: "cover" | "contain";
  aspect?: string;
};

/**
 * One image, muted video loop or live page. Videos start only when on screen
 * and never under prefers-reduced-motion, where the poster stands in for them.
 * Live pages run only where `live` is set (the case-study page itself); cards
 * and other small spots get the poster.
 */
export function WorkMedia({
  item,
  className,
  eager = false,
  live = false,
  active = true,
  loop = true,
  onEnded,
}: {
  item: WorkMediaItem;
  className?: string;
  eager?: boolean;
  live?: boolean;
  /** False while the item sits behind another carousel slide. */
  active?: boolean;
  loop?: boolean;
  onEnded?: (video: HTMLVideoElement) => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!active) {
      // Start from the top next time this slide comes round.
      el.pause();
      if (el.currentTime > 0) el.currentTime = 0;
      return;
    }
    if (prefersReducedMotion()) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [active]);

  const frame = cn(
    "block h-full w-full",
    item.fit === "contain" ? "object-contain" : "object-cover object-top",
    className,
  );
  const shape = item.aspect ? { aspectRatio: item.aspect } : undefined;

  if (isLivePage(item.src)) {
    if (live) return <LiveFrame item={item} active={active} />;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={frame}
        style={shape}
        src={item.poster}
        alt={item.alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
      />
    );
  }

  if (isVideo(item.src)) {
    return (
      <video
        ref={ref}
        className={frame}
        style={shape}
        src={item.src}
        poster={item.poster}
        muted
        loop={loop}
        playsInline
        preload="none"
        aria-label={item.alt}
        onEnded={onEnded ? (e) => onEnded(e.currentTarget) : undefined}
      />
    );
  }
  // Same-origin static files of unknown size; next/image would need fixed
  // dimensions per file.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={frame}
      style={shape}
      src={item.src}
      alt={item.alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
    />
  );
}
