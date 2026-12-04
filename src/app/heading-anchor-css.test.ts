import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(__dirname, "globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("heading # link on touch screens", () => {
  it("takes no taps while it is unseen, on a device with no hover or a coarse pointer", () => {
    const at = css.indexOf("@media (hover: none), (pointer: coarse) {");
    expect(at).toBeGreaterThan(-1);
    const block = css.slice(at, css.indexOf("\n  }", at));
    expect(block).toMatch(/\.hd-anchor:not\(:focus-visible\):not\(\.is-copied\)\s*\{[^}]*pointer-events:\s*none/);
  });
});
