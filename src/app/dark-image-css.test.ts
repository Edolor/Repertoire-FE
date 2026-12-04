import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(__dirname, "globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** The selectors of the rule that sets exactly this declaration. */
const selectorsFor = (decl: RegExp) => {
  const m = new RegExp(String.raw`([^{}]+)\{\s*${decl.source}\s*;?\s*\}`).exec(css);
  return (m?.[1] ?? "").split(",").map((s) => s.trim());
};

describe("dark-theme image filters", () => {
  const shot = selectorsFor(/filter:\s*brightness\(0\.85\)/);
  const diagram = selectorsFor(/filter:\s*invert\(0\.9\) hue-rotate\(180deg\)/);

  it("dims screenshots on the article page and in the desktop reader alike", () => {
    expect(shot).toContain("html.dark .article figure img");
    expect(shot).toContain("html.dark .os-reader figure img");
  });

  it("dims a case study's gallery screens and thumbnails like its inline stills", () => {
    expect(shot).toContain("html.dark .work-gallery img");
  });

  it("flips white-ground diagrams in the desktop reader as on the page", () => {
    const page = diagram.filter((s) => s.startsWith("html.dark .article "));
    expect(page.length).toBeGreaterThan(0);
    for (const s of page) expect(diagram).toContain(s.replace(".article ", ".os-reader "));
  });
});
