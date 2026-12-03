"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

export type WorkMediaItem = {
  src: string;
  alt: string;
  caption?: string;
  poster?: string;
  fit?: "cover" | "contain";
};

const isVideo = (src: string) => /\.(webm|mp4)$/.test(src);

/**
 * One image or muted video loop. Videos start only when on screen and never
 * under prefers-reduced-motion, where the poster stands in for them.
 */
export function WorkMedia({
  item,
  className,
  eager = false,
}: {
  item: WorkMediaItem;
  className?: string;
  eager?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const video = isVideo(item.src);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const frame = cn(
    "block h-full w-full",
    item.fit === "contain" ? "object-contain" : "object-cover object-top",
    className,
  );

  if (video) {
    return (
      <video
        ref={ref}
        className={frame}
        src={item.src}
        poster={item.poster}
        muted
        loop
        playsInline
        preload="none"
        aria-label={item.alt}
      />
    );
  }
  // Same-origin static files of unknown size; next/image would need fixed
  // dimensions per file.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={frame}
      src={item.src}
      alt={item.alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
    />
  );
}
