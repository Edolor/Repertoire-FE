import { describe, it, expect } from "vitest";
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

  it("dims a zoomed screenshot and flips a zoomed diagram in the dark theme", () => {
    expect(css).toMatch(/html\.dark \.article figure img,\s*html\.dark img\[data-tone="shot"\]\s*\{\s*filter:\s*brightness\(0\.85\)/);
    expect(css).toMatch(/html\.dark img\[data-tone="diagram"\]\s*\{\s*filter:\s*invert\(0\.9\) hue-rotate\(180deg\)/);
  });
});
