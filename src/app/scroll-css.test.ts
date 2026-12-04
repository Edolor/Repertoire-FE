import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(__dirname, "globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("scroll offsets under the chapter bar", () => {
  // Below 1280px a long piece has a 64px header plus a 46px chapter bar
  // stuck to the top: anything scrolled to or focused must clear 110px.
  it("pads the page's scroll area past the bar on pieces that have one", () => {
    const block = /@media \(max-width: 1279\.98px\)\s*\{([\s\S]*?)\n  \}/.exec(
      css.slice(css.indexOf("html:has(.chapter-bar)") - 200),
    )?.[1] ?? "";
    expect(block).toMatch(/html:has\(\.chapter-bar\)\s*\{[^}]*scroll-padding-top:\s*112px/);
    // Jump targets keep landing 112px down rather than 32px lower still.
    expect(block).toMatch(
      /html:has\(\.chapter-bar\) \.prose \[id\],\s*html:has\(\.chapter-bar\) \.prose \.mnote,\s*html:has\(\.chapter-bar\) \.work-gallery-head\s*\{[^}]*scroll-margin-top:\s*0/,
    );
  });

  it("lands a jump to a case study's gallery where a jump to a section lands", () => {
    expect(css).toMatch(/\.prose \[id\],\s*\.prose \.mnote,\s*\.work-gallery-head\s*\{[^}]*scroll-margin-top:\s*32px/);
  });
});
