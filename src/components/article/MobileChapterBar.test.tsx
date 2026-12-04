import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { MobileChapterBar } from "./MobileChapterBar";
import { stage } from "./spy-test-utils";

const sections = [
  { id: "setup", title: "The setup" },
  { id: "result", title: "What changed" },
  { id: "limits", title: "Where it stops" },
];

const toggle = () => screen.getByRole("button");
const sheet = () => screen.getByRole("navigation", { hidden: true });

let page: ReturnType<typeof stage>;
beforeEach(() => {
  page = stage(sections.map((s) => s.id));
});
afterEach(() => page.cleanup());

describe("MobileChapterBar", () => {
  it("starts closed, with the sheet hidden and linked to its button", () => {
    render(<MobileChapterBar sections={sections} />);
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(toggle()).toHaveAttribute("aria-controls", sheet().id);
    expect(sheet()).not.toBeVisible();
    expect(toggle()).toHaveTextContent("00On this page");
  });

  it("shows the section being read in the bar", () => {
    render(<MobileChapterBar sections={sections} />);
    page.scrollTo({ setup: -800, result: 90, limits: 900 });
    expect(toggle()).toHaveTextContent("02What changed");
    expect(toggle()).toHaveClass("has-current");
  });

  it("opens on click and closes on a second click", () => {
    render(<MobileChapterBar sections={sections} />);
    fireEvent.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(sheet()).toBeVisible();
    fireEvent.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(sheet()).not.toBeVisible();
  });

  it("closes on Escape and returns focus to the button", () => {
    render(<MobileChapterBar sections={sections} />);
    fireEvent.click(toggle());
    screen.getByRole("link", { name: /What changed/ }).focus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(sheet()).not.toBeVisible();
    expect(toggle()).toHaveFocus();
  });

  it("moves focus to its button without scrolling the page, on a press and on Escape", () => {
    render(<MobileChapterBar sections={sections} />);
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    // The browser's own focus on press is held back; the click focuses in place.
    expect(fireEvent.mouseDown(toggle())).toBe(false);
    fireEvent.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(toggle()).toHaveFocus();
    fireEvent.click(toggle());
    fireEvent.click(toggle());
    expect(focus.mock.calls.length).toBeGreaterThan(0);
    for (const [opts] of focus.mock.calls) expect(opts).toEqual({ preventScroll: true });
  });

  it("closes on a pointer press outside, not inside", () => {
    render(<MobileChapterBar sections={sections} />);
    fireEvent.click(toggle());
    fireEvent.pointerDown(screen.getByRole("link", { name: /The setup/ }));
    expect(sheet()).toBeVisible();
    fireEvent.pointerDown(document.body);
    expect(sheet()).not.toBeVisible();
  });

  it("closes and jumps when a section is chosen", () => {
    const into = vi.fn();
    document.getElementById("limits")!.scrollIntoView = into;
    render(<MobileChapterBar sections={sections} />);
    fireEvent.click(toggle());
    const click = fireEvent.click(screen.getByRole("link", { name: /Where it stops/ }));
    expect(click).toBe(false);
    expect(sheet()).not.toBeVisible();
    expect(into).toHaveBeenCalledOnce();
    expect(window.location.hash).toBe("#limits");
  });

  it("jumps to the heading in its own article, not a same-id one earlier in the page", () => {
    const decoy = vi.fn();
    document.getElementById("limits")!.scrollIntoView = decoy;
    const article = document.createElement("article");
    const own = document.createElement("h2");
    own.id = "limits";
    own.scrollIntoView = vi.fn();
    const bar = document.createElement("div");
    article.append(bar, own);
    document.body.appendChild(article);
    render(<MobileChapterBar sections={sections} />, { container: bar });
    fireEvent.click(toggle());
    fireEvent.click(screen.getByRole("link", { name: /Where it stops/ }));
    expect(own.scrollIntoView).toHaveBeenCalledOnce();
    expect(decoy).not.toHaveBeenCalled();
    article.remove();
  });

  it("moves focus to the first section when the sheet opens with none current", () => {
    render(<MobileChapterBar sections={sections} />);
    fireEvent.click(toggle());
    expect(screen.getByRole("link", { name: /The setup/ })).toHaveFocus();
  });

  it("moves focus to the section being read when the sheet opens", () => {
    render(<MobileChapterBar sections={sections} />);
    page.scrollTo({ setup: -800, result: 90, limits: 900 });
    fireEvent.click(toggle());
    expect(screen.getByRole("link", { name: /What changed/ })).toHaveFocus();
  });

  it("moves focus into the sheet without scrolling the page", () => {
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    render(<MobileChapterBar sections={sections} />);
    fireEvent.click(toggle());
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("closes when the window widens to the rail's width while open", () => {
    const listeners: Array<() => void> = [];
    const wide = { matches: false };
    vi.stubGlobal("matchMedia", (q: string) => ({
      get matches() {
        return q === "(min-width: 1280px)" && wide.matches;
      },
      media: q,
      addEventListener: (_: string, fn: () => void) => listeners.push(fn),
      removeEventListener: (_: string, fn: () => void) => listeners.splice(listeners.indexOf(fn), 1),
    }));
    window.matchMedia = globalThis.matchMedia;
    render(<MobileChapterBar sections={sections} />);
    fireEvent.click(toggle());
    expect(sheet()).toBeVisible();
    wide.matches = true;
    act(() => listeners.forEach((fn) => fn()));
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(sheet()).not.toBeVisible();
  });

  it("leaves a modified click on a row to the browser, for a new tab or window", () => {
    const into = vi.fn();
    document.getElementById("limits")!.scrollIntoView = into;
    render(<MobileChapterBar sections={sections} />);
    fireEvent.click(toggle());
    const row = screen.getByRole("link", { name: /Where it stops/ });
    for (const mod of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }]) {
      expect(fireEvent.click(row, mod)).toBe(true);
    }
    expect(into).not.toHaveBeenCalled();
    expect(sheet()).toBeVisible();
  });

  it("ships a no-script rule that sets the list out in place of the button", () => {
    const html = renderToString(<MobileChapterBar sections={sections} />);
    const css = /<noscript><style>(.*?)<\/style><\/noscript>/s.exec(html)?.[1] ?? "";
    expect(css).toMatch(/\.chapter-bar\s*\{[^}]*position:\s*static\s*!important/);
    expect(css).toMatch(/\.chapter-bar-button\s*\{[^}]*display:\s*none\s*!important/);
    expect(css).toMatch(/\.chapter-sheet\[hidden\]\s*\{[^}]*display:\s*block\s*!important/);
    // Every section is in the server markup as a plain link.
    expect(html).toContain('href="#limits"');
  });
});
