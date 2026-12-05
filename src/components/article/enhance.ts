import { prefersReducedMotion } from "@/lib/media";
import { byId, decodeHash, reaim, scrollToId } from "./scroll";

/**
 * Copy text to the clipboard, returning whether it worked. Prefers the async
 * Clipboard API but falls back to the legacy execCommand path, which works in
 * a user-gesture handler even when the async API is blocked (lost focus,
 * missing permission, insecure context).
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  // Selecting the stand-in textarea takes focus; give it back afterwards,
  // in place, so keyboard users carry on from where they were.
  const prev = document.activeElement as HTMLElement | null;
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  } finally {
    if (prev && prev !== document.body && prev.isConnected) prev.focus({ preventScroll: true });
  }
}

const RESET_MS = 1800;

/**
 * A margin note is written twice and CSS shows one: the inline copy (the
 * #note-N target) below 1280px, the float copy beside its reference above.
 * Returns whichever is on screen.
 */
function shownNote(root: ParentNode, id: string): HTMLElement | null {
  const inline = byId(root, id);
  if (!inline || inline.getClientRects().length) return inline;
  const sup = byId(root, `note-ref-${id.slice("note-".length)}`)?.parentElement;
  const float = sup?.nextElementSibling;
  return float instanceof HTMLElement && float.classList.contains("mnote-float") ? float : inline;
}

export type Zoom = { src: string; alt: string; tone: "shot" | "diagram" };

// White-ground diagrams; the dark theme flips these rather than dimming them
// (the same selectors as the html.dark rules in globals.css).
const DIAGRAM = '.diagram, .prose figure img[src*="/fig-"], .prose figure img[src$="/bench.webp"]';

/**
 * Wires up compiled article HTML (src/lib/rehype), all additive so the piece
 * reads the same if this never runs:
 *  - figure images open in a zoom view (click, or Enter or Space once
 *    focused) and load lazily
 *  - each code header's Copy button appears and copies its block
 *  - each heading's "#" copies the section's link and goes there
 *  - other links within the article (references, notes) glide there and
 *    land where a rail jump does
 *  - charts below the fold draw in once when they come into view
 *  - a table that scrolls sideways fades at the edge it can scroll to
 * `permalink` is the article's own path, for when it is shown somewhere
 * else (the desktop reader window); it defaults to the current page. Given
 * one, jumps inside the article leave the host page's address as it is.
 * Returns a cleanup function.
 */
export function enhanceArticle(
  root: HTMLElement,
  { onZoom, permalink }: { onZoom: (img: Zoom) => void; permalink?: string },
): () => void {
  const cleanups: Array<() => void> = [];
  // Away from its own page, an article's "#id" is not the page's to record.
  const record = permalink === undefined;
  const on = (el: Element, type: string, fn: EventListener) => {
    el.addEventListener(type, fn);
    cleanups.push(() => el.removeEventListener(type, fn));
  };

  // One polite live region per article: copy results reach screen readers.
  let live: HTMLElement | null = null;
  const announce = (message: string) => {
    if (!live) {
      live = document.createElement("p");
      live.className = "sr-only";
      live.setAttribute("role", "status");
      live.setAttribute("aria-live", "polite");
      root.appendChild(live);
      const made = live;
      cleanups.push(() => made.remove());
    }
    // Cleared first, so the same message twice is still read out.
    live.textContent = "";
    const at = live;
    window.setTimeout(() => (at.textContent = message), 50);
  };

  // Filtered with closest() rather than a ".prose figure" selector, which
  // some engines (jsdom's) do not match when root is the .prose itself.
  const zoomable = Array.from(root.querySelectorAll<HTMLImageElement>("figure:not(.chart) img")).filter((img) =>
    img.closest(".prose"),
  );
  zoomable.forEach((img) => {
    img.classList.add("zoomable");
    img.closest("figure")?.classList.add("has-zoom");
    img.loading = "lazy";
    img.decoding = "async";
    const tone = img.matches(DIAGRAM) ? "diagram" : "shot";
    const open = () => onZoom({ src: img.currentSrc || img.src, alt: img.alt, tone });
    // Reachable and named for keyboard and screen-reader users too.
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", img.alt ? `Enlarge image: ${img.alt}` : "Enlarge image");
    on(img, "click", open);
    on(img, "keydown", (e) => {
      const key = (e as KeyboardEvent).key;
      if (key !== "Enter" && key !== " ") return;
      e.preventDefault();
      open();
    });
  });

  root.querySelectorAll<HTMLElement>(".code-figure").forEach((fig) => {
    const btn = fig.querySelector<HTMLButtonElement>(".code-copy");
    const code = fig.querySelector("pre code") as HTMLElement | null;
    if (!btn || !code) return;
    const label = btn.querySelector(".code-copy-label");
    // "Copy app.ts": the button's name carries the state while it shows.
    const name = btn.getAttribute("aria-label");
    const file = name?.replace(/^Copy\s*/, "") ?? "";
    let timer = 0;
    const set = (text: string, cls?: string, spoken?: string) => {
      btn.classList.remove("is-copied", "is-error");
      if (cls) btn.classList.add(cls);
      if (label) label.textContent = text;
      if (name) btn.setAttribute("aria-label", spoken ?? name);
    };
    btn.hidden = false;
    on(btn, "click", async () => {
      const ok = await copyText(code.innerText);
      window.clearTimeout(timer);
      if (ok) set("Copied", "is-copied", `Copied ${file}`.trim());
      else set("Failed", "is-error", file ? `Copy failed: ${file}` : "Copy failed");
      announce(ok ? "Copied" : "Copy failed");
      timer = window.setTimeout(() => set("Copy"), RESET_MS);
    });
    cleanups.push(() => window.clearTimeout(timer));
  });

  // A touch screen has no hover to reveal the # link, so it would be a
  // focus stop with nothing to show. Keep it out of the tab order there.
  const touch = typeof window.matchMedia === "function" && window.matchMedia("(hover: none)").matches;
  root.querySelectorAll<HTMLAnchorElement>(".hd-anchor").forEach((a) => {
    if (touch) a.tabIndex = -1;
    let timer = 0;
    on(a, "click", (e) => {
      const ev = e as MouseEvent;
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      e.preventDefault();
      const id = decodeHash(a.hash.slice(1));
      const url = `${location.origin}${permalink ?? location.pathname}#${id}`;
      void copyText(url).then((ok) => {
        announce(ok ? "Link copied" : "Could not copy the link");
        if (!ok) return;
        a.classList.add("is-copied");
        window.clearTimeout(timer);
        timer = window.setTimeout(() => a.classList.remove("is-copied"), RESET_MS);
      });
      scrollToId(id, { root, record });
    });
    cleanups.push(() => window.clearTimeout(timer));
  });

  // In-text links to a place in the article take the rail's path rather
  // than the page-wide smooth scroll, so every jump lands in the same spot.
  root.querySelectorAll<HTMLAnchorElement>('.prose a[href^="#"]:not(.hd-anchor)').forEach((a) => {
    on(a, "click", (e) => {
      const ev = e as MouseEvent;
      if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      const id = decodeHash(a.hash.slice(1));
      const target = /^note-\d+$/.test(id) ? shownNote(root, id) : byId(root, id);
      if (!target) return;
      e.preventDefault();
      scrollToId(id, { target, record });
    });
  });

  // A #note-N deep link on a wide screen points at the hidden inline copy,
  // which the browser cannot scroll to; bring the float copy up instead.
  const hash = decodeHash(location.hash.slice(1));
  if (/^note-\d+$/.test(hash)) {
    const note = shownNote(root, hash);
    if (note && note.id !== hash) note.scrollIntoView({ block: "start" });
  }

  // The browser's own landing on a #id deep link ends a few px short of
  // where an in-page jump puts it (under the chapter bar below 1280px).
  // Once the load and its scroll are done and the page is still, put it
  // where a jump would. Only on the article's own page.
  const landing = hash && record ? (/^note-\d+$/.test(hash) ? shownNote(root, hash) : byId(root, hash)) : null;
  if (landing) {
    let cancel = () => {};
    const start = () => (cancel = reaim(landing, { settle: 20 }));
    if (document.readyState === "complete") start();
    else on(window as unknown as Element, "load", start);
    cleanups.push(() => cancel());
  }

  // A table wider than its column fades at the edge it can still scroll to.
  const wraps = root.querySelectorAll<HTMLElement>(".table-wrap");
  if (wraps.length) {
    const markOne = (w: HTMLElement) =>
      w.classList.toggle("can-scroll-right", w.scrollWidth - w.clientWidth - w.scrollLeft > 2);
    const mark = () => wraps.forEach(markOne);
    mark();
    wraps.forEach((w) => on(w, "scroll", () => markOne(w)));
    on(window as unknown as Element, "resize", mark);
  }

  const charts = root.querySelectorAll<HTMLElement>("figure.chart");
  if (charts.length && !prefersReducedMotion() && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-drawn");
          io.unobserve(entry.target);
        }
      },
      { threshold: 0.35 },
    );
    charts.forEach((chart) => {
      // A chart already on screen stays as it is; only ones below the fold wait.
      if (chart.getBoundingClientRect().top < window.innerHeight) return;
      chart.classList.add("will-draw");
      io.observe(chart);
    });
    cleanups.push(() => io.disconnect());
  }

  return () => cleanups.forEach((fn) => fn());
}
