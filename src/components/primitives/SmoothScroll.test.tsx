import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";

const scrollTo = vi.fn();
vi.mock("lenis", () => ({
  default: class {
    velocity = 0;
    scrollTo = scrollTo;
    on() {}
    raf() {}
    destroy() {}
  },
}));
vi.mock("@/components/os/OsModeContext", () => ({ useOsMode: () => ({ active: false }) }));

import { SmoothScroll } from "./SmoothScroll";

function page(html: string) {
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.appendChild(host);
  return host;
}

// What next/link does on a plain click: it handles the navigation and
// prevents the browser's default before the document hears the click.
const clickLikeLink = (a: Element) => {
  a.addEventListener("click", (e) => e.preventDefault(), { once: true });
  a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
};

afterEach(() => {
  document.body.innerHTML = "";
  scrollTo.mockClear();
});

describe("SmoothScroll", () => {
  it("glides to a same-page section from a link, even one next/link has handled", () => {
    render(<SmoothScroll />);
    const host = page('<a href="#contact">Contact</a><section id="contact"></section>');
    clickLikeLink(host.querySelector("a")!);
    expect(scrollTo).toHaveBeenCalledWith(host.querySelector("#contact"), { offset: -72 });
  });

  it("leaves a modified or non-primary click to the browser, for a new tab or window", () => {
    render(<SmoothScroll />);
    const host = page(
      '<a href="#contact">Contact</a><section id="contact"></section>' +
        '<article class="article"><a class="rail-row" href="#results">Results</a><h2 id="results">Results</h2></article>',
    );
    const mods = [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }];
    for (const a of Array.from(host.querySelectorAll("a"))) {
      for (const mod of mods) {
        const ev = new MouseEvent("click", { bubbles: true, cancelable: true, ...mod });
        a.dispatchEvent(ev);
        expect(ev.defaultPrevented, `${a.getAttribute("href")} ${JSON.stringify(mod)}`).toBe(false);
      }
    }
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("leaves links inside an article to the article's own scrolling", () => {
    render(<SmoothScroll />);
    const host = page('<article class="article"><a href="#results">#</a><h2 id="results">Results</h2></article>');
    clickLikeLink(host.querySelector("a")!);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
