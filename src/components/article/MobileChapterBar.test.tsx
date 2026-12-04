import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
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
});
