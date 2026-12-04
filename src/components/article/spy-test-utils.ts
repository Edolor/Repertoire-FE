import { act } from "@testing-library/react";
import { vi } from "vitest";

/**
 * Headings in the document whose positions a test can set, plus a frame
 * queue so scroll handlers run when the test says so.
 */
export function stage(ids: string[]) {
  const tops: Record<string, number> = {};
  for (const id of ids) {
    const h = document.createElement("h2");
    h.id = id;
    h.getBoundingClientRect = () => ({ top: tops[id] ?? 9999 }) as DOMRect;
    document.body.appendChild(h);
  }
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 10_000 });

  return {
    /** Put each heading's top edge at the given distance from the window top, then scroll. */
    scrollTo(positions: Record<string, number>, { end = false } = {}) {
      Object.assign(tops, positions);
      Object.defineProperty(document.documentElement, "scrollHeight", {
        configurable: true,
        value: end ? window.innerHeight : 10_000,
      });
      act(() => {
        window.dispatchEvent(new Event("scroll"));
        frames.splice(0).forEach((f) => f(0));
      });
    },
    cleanup() {
      for (const id of ids) document.getElementById(id)?.remove();
    },
  };
}
