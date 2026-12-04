import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLenis } from "@/lib/lenis";
import { reaim, scrollToId } from "./scroll";

// A page whose scroll position and target position the test sets, with
// animation frames run on demand.
let frames: FrameRequestCallback[] = [];
let y = 0;
const run = (n: number) => {
  for (let i = 0; i < n; i++) frames.splice(0).forEach((f) => f(0));
};
const target = (top: () => number) => {
  const el = document.createElement("h2");
  el.id = "late";
  el.getBoundingClientRect = () => ({ top: top() }) as DOMRect;
  el.scrollIntoView = () => {};
  document.body.appendChild(el);
  return el;
};

beforeEach(() => {
  frames = [];
  y = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  Object.defineProperty(window, "scrollY", { configurable: true, get: () => y });
  Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 50_000 });
  vi.stubGlobal("scrollTo", vi.fn(({ top }: { top: number }) => (y = top)));
});
afterEach(() => {
  document.body.innerHTML = "";
  setLenis(null);
  history.replaceState(null, "", "/");
});

describe("reaim", () => {
  it("puts the target back at its landing once the page is still, if it ended more than 4px off", () => {
    // Images above loaded during the glide: the target sits 875px down, not at 0.
    let top = 875;
    const el = target(() => top - y);
    reaim(el);
    run(3);
    expect(window.scrollTo).not.toHaveBeenCalled();
    run(10);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 875, behavior: "instant" });
    top = 877; // within 4px: left alone
    run(20);
    expect(window.scrollTo).toHaveBeenCalledOnce();
  });

  it("waits while the page is still moving", () => {
    const el = target(() => 900 - y);
    reaim(el);
    for (let i = 0; i < 30; i++) {
      y += 10; // a glide in progress
      run(1);
    }
    expect(window.scrollTo).not.toHaveBeenCalled();
    run(8);
    expect(window.scrollTo).toHaveBeenCalledOnce();
  });

  it("gives up after a few tries, and when the reader scrolls", () => {
    const el = target(() => 500); // never moves, whatever the scroll
    reaim(el, { tries: 2 });
    run(100);
    expect(window.scrollTo).toHaveBeenCalledTimes(2);

    vi.mocked(window.scrollTo).mockClear();
    reaim(target(() => 500));
    run(2);
    window.dispatchEvent(new Event("wheel"));
    run(30);
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("corrects through the smooth scroller when it runs, at once", () => {
    const lenisTo = vi.fn();
    setLenis({ scrollTo: lenisTo } as never, () => {});
    reaim(target(() => 875));
    run(10);
    expect(lenisTo).toHaveBeenCalledWith(875, { immediate: true });
  });
});

describe("scrollToId", () => {
  it("lands at the target even when the page grows above it during the glide", () => {
    let top = 4000;
    const el = target(() => top - y);
    const lenisTo = vi.fn((dest: unknown) => {
      if (dest === el) y = 4000; // the glide, aimed at where the target was
      else if (typeof dest === "number") y = dest;
    });
    setLenis({ scrollTo: lenisTo } as never, () => {});
    scrollToId("late");
    top = 4535; // lazy images above it loaded on the way
    run(10);
    expect(lenisTo).toHaveBeenLastCalledWith(4535, { immediate: true });
    expect(el.getBoundingClientRect().top).toBe(0);
  });
});
