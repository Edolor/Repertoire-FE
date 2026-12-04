import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { Lightbox } from "./Lightbox";

const css = readFileSync(join(__dirname, "..", "..", "app", "globals.css"), "utf8");

describe("Lightbox", () => {
  it("marks the zoomed image with its tone so the dark theme treats it as in the article", () => {
    render(<Lightbox src="/a.webp" alt="A shot" tone="diagram" onClose={() => {}} />);
    expect(screen.getByRole("img", { name: "A shot" })).toHaveAttribute("data-tone", "diagram");
  });

  it("takes focus to its Close button and gives it back to the opener, scrolling nothing", () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    const { unmount } = render(<Lightbox src="/a.webp" alt="A shot" onClose={() => {}} />);
    expect(screen.getByRole("button", { name: "Close preview" })).toHaveFocus();
    unmount();
    expect(opener).toHaveFocus();
    for (const [opts] of focus.mock.calls) expect(opts).toEqual({ preventScroll: true });
    opener.remove();
  });

  it("dims a zoomed screenshot and flips a zoomed diagram in the dark theme", () => {
    expect(css).toMatch(/html\.dark img\[data-tone="shot"\]\s*\{\s*filter:\s*brightness\(0\.85\)/);
    expect(css).toMatch(/html\.dark img\[data-tone="diagram"\]\s*\{\s*filter:\s*invert\(0\.9\) hue-rotate\(180deg\)/);
  });
});
