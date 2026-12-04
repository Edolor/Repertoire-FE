import { getLenis, wakeLenis } from "@/lib/lenis";
import { prefersReducedMotion } from "@/lib/media";

/**
 * Brings a section or figure to the top of the reading area and records it in
 * the URL. Lenis, when it runs, glides there; it honours the target's
 * scroll-margin-top and the page's scroll-padding-top, as a native jump does,
 * so both land in the same place (112px down: header, gap). `target` stands
 * in for the element with that id when another copy of it is the one on
 * screen (a margin note's float copy).
 */
export function scrollToId(id: string, target?: HTMLElement | null) {
  const el = target ?? document.getElementById(id);
  if (!el) return;
  const lenis = getLenis();
  if (lenis) {
    wakeLenis();
    lenis.scrollTo(el);
  } else {
    el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  }
  history.pushState(null, "", `#${id}`);
  // Keyboard and screen-reader users continue from the section they chose.
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
}

/** Two-digit index numeral: 1 -> "01". */
export const pad2 = (n: number) => String(n).padStart(2, "0");
