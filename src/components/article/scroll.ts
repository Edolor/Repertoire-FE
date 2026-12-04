import { getLenis, wakeLenis } from "@/lib/lenis";
import { prefersReducedMotion } from "@/lib/media";

/**
 * Brings a section or figure to the top of the reading area and records it in
 * the URL. Lenis, when it runs, glides there; it honours the target's
 * scroll-margin-top and the page's scroll-padding-top, as a native jump does,
 * so both land in the same place (112px down: header, gap). The id is looked
 * up inside `root`, so a reader window finds its own copy rather than the
 * page behind it. `target` stands in for the element with that id when
 * another copy of it is the one on screen (a margin note's float copy).
 * `record: false` leaves the address bar alone, for an article shown away
 * from its own page (the desktop reader window), whose "#id" would land on
 * the page behind it.
 */
export function scrollToId(
  id: string,
  {
    root = document,
    target,
    record = true,
  }: { root?: ParentNode; target?: HTMLElement | null; record?: boolean } = {},
) {
  const el = target ?? byId(root, id);
  if (!el) return;
  const lenis = getLenis();
  if (lenis) {
    wakeLenis();
    lenis.scrollTo(el);
  } else {
    el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  }
  // The glide is aimed at where the target is now; images loading above it
  // or a resize on the way can move it. Check again once the page is still.
  cancelReaim();
  cancelReaim = reaim(el);
  if (record) {
    // A second jump to the same place adds no history entry, as a native
    // same-hash link does not.
    const same = decodeHash(location.hash.slice(1)) === id;
    history[same ? "replaceState" : "pushState"](null, "", `#${id}`);
  }
  // Keyboard and screen-reader users continue from the section they chose.
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
}

let cancelReaim: () => void = () => {};

/** How far down the window a jump leaves an element: the page's scroll padding plus its scroll margin. */
export function landingTop(el: HTMLElement): number {
  const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  return pad + (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
}

/** Frames the page must hold still before a landing is checked. */
const STILL_FRAMES = 6;
/** About ten seconds at 60fps, after which a landing is left as it is. */
const MAX_FRAMES = 600;

/**
 * Once the page stops moving, puts `el` back at landingTop if it ended more
 * than 4px away (a glide aimed before images above it loaded, a resize mid-
 * glide, a native hash landing). Tries at most `tries` times and stops as
 * soon as the reader scrolls. Returns a function that cancels it.
 */
export function reaim(
  el: HTMLElement,
  { tries = 3, settle = STILL_FRAMES }: { tries?: number; settle?: number } = {},
): () => void {
  let raf = 0;
  let frames = 0;
  let still = 0;
  let last = Number.NaN;
  let left = tries;
  let stopped = false;
  const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  const stop = () => {
    stopped = true;
    cancelAnimationFrame(raf);
    events.forEach((t) => window.removeEventListener(t, stop));
  };
  events.forEach((t) => window.addEventListener(t, stop, { passive: true }));
  const tick = () => {
    if (stopped) return;
    if (!el.isConnected || ++frames > MAX_FRAMES) return stop();
    const y = window.scrollY;
    still = y === last ? still + 1 : 0;
    last = y;
    if (still >= settle) {
      const off = el.getBoundingClientRect().top - landingTop(el);
      const bottom = document.documentElement.scrollHeight - window.innerHeight;
      // Close enough, out of tries, or the page cannot scroll any further.
      if (Math.abs(off) <= 4 || left-- <= 0 || (off > 0 && y >= bottom - 1)) return stop();
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(y + off, { immediate: true });
      else window.scrollTo({ top: y + off, behavior: "instant" });
      still = 0;
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return stop;
}

/** The element with this id inside `root`, not a same-id one elsewhere on the page. */
export function byId(root: ParentNode, id: string): HTMLElement | null {
  // An attribute match rather than "#id": some selector engines (jsdom's)
  // answer "#id" through getElementById and miss the copy inside root.
  return root.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`);
}

/**
 * A URL fragment as the id it names. A stray "%" (a hand-typed "#100%")
 * is not valid percent-encoding and would throw, so it stays as typed.
 */
export function decodeHash(hash: string): string {
  try {
    return decodeURIComponent(hash);
  } catch {
    return hash;
  }
}

/** Two-digit index numeral: 1 -> "01". */
export const pad2 = (n: number) => String(n).padStart(2, "0");
