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
