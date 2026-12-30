"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { isLivePage, isVideo } from "@/lib/inline-media";
import { isNarrowScreen, prefersReducedMotion } from "@/lib/media";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { LiveFrame } from "./LiveFrame";

export type WorkMediaItem = {
  src: string;
  alt: string;
  caption?: string;
  poster?: string;
  fit?: "cover" | "contain";
  aspect?: string;
};

type WebkitVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

/**
 * Opens a clip in the browser's own fullscreen player. iPhone Safari has no
 * element fullscreen, only the video-specific webkitEnterFullscreen.
 */
export function openFullscreen(video: HTMLVideoElement) {
  video.play().catch(() => {});
  if (typeof video.requestFullscreen === "function") {
    video.requestFullscreen().catch(() => {});
    return;
  }
  try {
    (video as WebkitVideo).webkitEnterFullscreen?.();
  } catch {
    // Not loaded yet; the next tap will work.
  }
}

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
  expandable = false,
  onFullscreen,
}: {
  item: WorkMediaItem;
  className?: string;
  eager?: boolean;
  live?: boolean;
  /** False while the item sits behind another carousel slide. */
  active?: boolean;
  loop?: boolean;
  onEnded?: (video: HTMLVideoElement) => void;
  /**
   * Phone widths only: a tap on the clip, or the Full screen button, opens it
   * in the native player. Wider screens look and behave as before.
   */
  expandable?: boolean;
  onFullscreen?: (on: boolean) => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  // Reduced motion: clips never start on their own, so give the reader the
  // player's own controls to start one when they choose. Cards are links, so
  // theirs show the poster alone. Read after mount so
  // the server and first client render match, and followed when it changes.
  const manual = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || !expandable) return;
    const set = (on: boolean) => {
      // Loop with controls while full screen, so the clip doesn't end and
      // move a carousel on behind the reader.
      el.controls = on;
      el.loop = on || loop;
      if (on) el.play().catch(() => {});
      onFullscreen?.(on);
    };
    const onChange = () => set(document.fullscreenElement === el);
    const begin = () => set(true);
    const end = () => set(false);
    el.addEventListener("fullscreenchange", onChange);
    el.addEventListener("webkitbeginfullscreen", begin);
    el.addEventListener("webkitendfullscreen", end);
    return () => {
      el.removeEventListener("fullscreenchange", onChange);
      el.removeEventListener("webkitbeginfullscreen", begin);
      el.removeEventListener("webkitendfullscreen", end);
    };
  }, [expandable, loop, onFullscreen]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!active) {
      // Start from the top next time this slide comes round.
      el.pause();
      if (el.currentTime > 0) el.currentTime = 0;
      return;
    }
    if (manual || prefersReducedMotion()) {
      // Switched to reduced motion mid-clip: stop, and leave it to the reader.
      if (manual) el.pause();
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [active, manual]);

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
    const video = (
      <video
        ref={ref}
        className={frame}
        style={shape}
        src={item.src}
        poster={item.poster}
        muted
        loop={loop}
        playsInline
        controls={manual && expandable}
        preload="none"
        aria-label={item.alt}
        onEnded={onEnded ? (e) => onEnded(e.currentTarget) : undefined}
        onClick={
          expandable
            ? (e) => {
                if (isNarrowScreen()) openFullscreen(e.currentTarget);
              }
            : undefined
        }
      />
    );
    if (!expandable) return video;
    return (
      <div className="relative">
        {video}
        <button
          type="button"
          aria-label={`Full screen: ${item.alt}`}
          onClick={() => ref.current && openFullscreen(ref.current)}
          className="hit block w-full px-3 py-2 text-right font-mono text-xs text-text/70 underline decoration-divider underline-offset-4 hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link sm:hidden"
        >
          Full screen
        </button>
      </div>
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
