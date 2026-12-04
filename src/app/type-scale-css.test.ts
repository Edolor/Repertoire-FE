import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(__dirname, "globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("type scale", () => {
  // A reader's default font size (not zoom) sets 1rem. Sizes in px ignore
  // it, so articles would stay small for someone who has asked for larger
  // text.
  it("sets every font size and line height relative to the reader's default", () => {
    const fixed = css.match(/(?:font-size|line-height)\s*:[^;]*\d(?:\.\d+)?px[^;]*;/g) ?? [];
    expect(fixed).toEqual([]);
  });

  it("lets the rows that hold one line of text grow with it", () => {
    const rule = (sel: string) => new RegExp(`\\n\\s*${sel.replace(/[.]/g, "\\.")}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? "";
    for (const sel of [".chapter-bar-button", ".code-head", ".code-copy"]) {
      expect(rule(sel), sel).not.toMatch(/(^|[^-])height:\s*\d+px/);
    }
    expect(rule(".hd-anchor")).toMatch(/height:\s*[\d.]+rem/);
  });
});
