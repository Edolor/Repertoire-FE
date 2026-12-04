import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { FIGURES_SHOWN, RailIndex } from "./RailIndex";
import { stage } from "./spy-test-utils";

const sections = [
  { id: "setup", title: "The setup" },
  { id: "result", title: "What changed" },
  { id: "limits", title: "Where it stops" },
];
const figures = [
  { id: "fig-1", label: "Fig 1", title: "Cost per run" },
  { id: "table-1", label: "Table 1", title: "Answer key" },
];

const row = (name: string) => screen.getByRole("link", { name: new RegExp(name) });
const current = () =>
  screen
    .getAllByRole("link")
    .filter((a) => a.getAttribute("aria-current") === "location")
    .map((a) => a.textContent);

let page: ReturnType<typeof stage>;
beforeEach(() => {
  page = stage(sections.map((s) => s.id));
});
afterEach(() => page.cleanup());

describe("RailIndex", () => {
  it("lists every section with a two-digit numeral", () => {
    render(<RailIndex sections={sections} />);
    expect(screen.getAllByRole("link").map((a) => a.textContent)).toEqual([
      "01The setup",
      "02What changed",
      "03Where it stops",
    ]);
  });

  it("marks nothing before the first heading reaches the line", () => {
    render(<RailIndex sections={sections} />);
    page.scrollTo({ setup: 400, result: 1200, limits: 2000 });
    expect(current()).toEqual([]);
  });

  it("marks the last heading that has passed the line as the reader scrolls", () => {
    render(<RailIndex sections={sections} />);
    page.scrollTo({ setup: 100, result: 900, limits: 1700 });
    expect(current()).toEqual(["01The setup"]);
    expect(row("The setup")).toHaveClass("is-active");

    page.scrollTo({ setup: -700, result: 120, limits: 900 });
    expect(current()).toEqual(["02What changed"]);
    expect(row("The setup")).not.toHaveClass("is-active");

    // Scrolling back up hands the mark back.
    page.scrollTo({ setup: 60, result: 860, limits: 1660 });
    expect(current()).toEqual(["01The setup"]);
  });

  it("marks the last section once the page cannot scroll further", () => {
    render(<RailIndex sections={sections} />);
    page.scrollTo({ setup: -900, result: 40, limits: 500 }, { end: true });
    expect(current()).toEqual(["03Where it stops"]);
  });

  it("shows the Figures group only when there are two or more figures", () => {
    const { rerender } = render(<RailIndex sections={sections} figures={figures.slice(0, 1)} />);
    expect(screen.queryByText("Figures")).toBeNull();
    rerender(<RailIndex sections={sections} figures={figures} />);
    expect(screen.getByText("Figures")).toBeInTheDocument();
    expect(row("Cost per run")).toHaveAttribute("href", "#fig-1");
  });

  it("folds figures past the first few behind a toggle", () => {
    const many = Array.from({ length: FIGURES_SHOWN + 2 }, (_, k) => ({
      id: `fig-${k + 1}`,
      label: `Fig ${k + 1}`,
      title: `Figure number ${k + 1}`,
    }));
    render(<RailIndex sections={sections} figures={many} />);
    const figs = () => document.querySelectorAll("#rail-figures li:not([hidden])").length;
    expect(figs()).toBe(FIGURES_SHOWN);
    const more = screen.getByRole("button", { name: `All figures (${many.length})` });
    expect(more).toHaveAttribute("aria-expanded", "false");
    expect(more).toHaveAttribute("aria-controls", "rail-figures");
    fireEvent.click(more);
    expect(figs()).toBe(many.length);
    expect(screen.getByRole("button", { name: "Fewer figures" })).toHaveAttribute("aria-expanded", "true");
  });

  it("ships every figure and a no-script rule that shows them all in place of the toggle", () => {
    const many = Array.from({ length: FIGURES_SHOWN + 2 }, (_, k) => ({
      id: `fig-${k + 1}`,
      label: `Fig ${k + 1}`,
      title: `Figure number ${k + 1}`,
    }));
    const html = renderToString(<RailIndex sections={sections} figures={many} />);
    for (const f of many) expect(html).toContain(`href="#${f.id}"`);
    const noscript = /<noscript>(.*?)<\/noscript>/s.exec(html)?.[1] ?? "";
    expect(noscript).toMatch(/\.rail-figures li\[hidden\]\s*\{[^}]*display:\s*list-item\s*!important/);
    expect(noscript).toMatch(/\.rail-more\s*\{[^}]*display:\s*none\s*!important/);
  });

  it("has no toggle when every figure fits", () => {
    render(<RailIndex sections={sections} figures={figures} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("drops backticks from figure titles", () => {
    render(<RailIndex sections={sections} figures={[...figures, { id: "fig-2", label: "Fig 2", title: "Run `npm i`" }]} />);
    expect(row("Run npm i")).toHaveAttribute("href", "#fig-2");
  });

  it("lists the facts it is given", () => {
    render(<RailIndex sections={sections} facts={[{ label: "Stack", value: "Python, Vue" }]} />);
    expect(screen.getByText("Stack").tagName).toBe("DT");
    expect(screen.getByText("Python, Vue").tagName).toBe("DD");
  });

  it("jumps to a section on click without a native hash jump", () => {
    const into = vi.fn();
    document.getElementById("result")!.scrollIntoView = into;
    render(<RailIndex sections={sections} />);
    const click = fireEvent.click(row("What changed"));
    expect(click).toBe(false); // default prevented
    expect(into).toHaveBeenCalledOnce();
    expect(window.location.hash).toBe("#result");
    expect(document.activeElement?.id).toBe("result");
  });

  it("jumps to the heading in its own article, not a same-id one earlier in the page", () => {
    const decoy = vi.fn();
    document.getElementById("result")!.scrollIntoView = decoy;
    const article = document.createElement("article");
    const own = document.createElement("h2");
    own.id = "result";
    own.scrollIntoView = vi.fn();
    const rail = document.createElement("div");
    article.append(rail, own);
    document.body.appendChild(article);
    render(<RailIndex sections={sections} />, { container: rail });
    fireEvent.click(row("What changed"));
    expect(own.scrollIntoView).toHaveBeenCalledOnce();
    expect(decoy).not.toHaveBeenCalled();
    expect(own).toHaveFocus();
    article.remove();
  });

  it("leaves modified clicks to the browser", () => {
    render(<RailIndex sections={sections} />);
    expect(fireEvent.click(row("What changed"), { metaKey: true })).toBe(true);
  });

  it("prints the date line when given one", () => {
    render(<RailIndex sections={sections} dateLabel="Updated" date="December 3, 2026" />);
    expect(screen.getByText("Updated December 3, 2026")).toBeInTheDocument();
  });

  describe("in a rail taller than the window", () => {
    const tall = (reduce: boolean) => {
      vi.stubGlobal("matchMedia", (q: string) => ({
        matches: reduce && q === "(prefers-reduced-motion: reduce)",
        media: q,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      window.matchMedia = globalThis.matchMedia;
      const { container } = render(<RailIndex sections={sections} />);
      const nav = container.querySelector<HTMLElement>("nav")!;
      Object.defineProperties(nav, {
        scrollHeight: { configurable: true, value: 2000 },
        clientHeight: { configurable: true, value: 300 },
      });
      nav.scrollTop = 900;
      nav.scrollTo = vi.fn() as typeof nav.scrollTo;
      page.scrollTo({ setup: 100, result: 900, limits: 1700 });
      return nav.scrollTo as ReturnType<typeof vi.fn>;
    };

    it("glides the active row into view", () => {
      expect(tall(false)).toHaveBeenCalledWith(expect.objectContaining({ behavior: "smooth" }));
    });

    it("moves it there at once under reduced motion", () => {
      expect(tall(true)).toHaveBeenCalledWith(expect.objectContaining({ behavior: "auto" }));
    });
  });
});
