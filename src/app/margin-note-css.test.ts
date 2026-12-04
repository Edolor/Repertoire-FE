import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(__dirname, "globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("margin note beside the text", () => {
  it("is left out of a copied paragraph", () => {
    const rule = /\n  \.prose \.mnote-float \{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(rule).toMatch(/(^|\s)user-select:\s*none/);
    expect(rule).toMatch(/-webkit-user-select:\s*none/);
  });
});
