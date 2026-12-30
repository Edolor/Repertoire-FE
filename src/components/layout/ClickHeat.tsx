"use client";

import { useEffect } from "react";
import { baseURL } from "@/urls";
import { HeatRecorder, framed, optedOut, targetTag, type HeatBatch } from "@/lib/clickHeat";

function post(batch: HeatBatch) {
  // keepalive lets the last batch leave as the page closes.
  void fetch(`${baseURL}/analytics/clicks/`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(batch),
    credentials: "omit",
    keepalive: true,
  }).catch(() => {});
}

/**
 * Records where people click, for the heatmap in the owner console.
 * Off unless NEXT_PUBLIC_CLICK_HEATMAP is "true".
 */
export function ClickHeat() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_CLICK_HEATMAP !== "true") return;
    if (optedOut(navigator) || framed(window)) return;

    const recorder = new HeatRecorder(post);
    const onClick = (event: MouseEvent) => {
      // Keyboard presses (Enter, Space) fire clicks with detail 0 at 0,0.
      if (!event.isTrusted || event.detail === 0) return;
      // Dialogs, the assistant panel and the desktop skin sit over the page,
      // so their clicks do not belong on its heatmap.
      if (document.documentElement.classList.contains("os-mode")) return;
      if (event.target instanceof Element && event.target.closest("[role=dialog], #assistant-panel")) return;
      recorder.add(window.location.pathname, window.innerWidth, {
        x: Math.round(event.clientX),
        y: Math.round(event.clientY + window.scrollY),
        t: targetTag(event.target),
      });
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") recorder.flush();
    };
    const flush = () => recorder.flush();

    document.addEventListener("click", onClick, { capture: true, passive: true });
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      recorder.flush();
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
    };
  }, []);

  return null;
}
