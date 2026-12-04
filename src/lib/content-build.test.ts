import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const pkg = JSON.parse(readFileSync(join(__dirname, "..", "..", "package.json"), "utf8"));

describe("content build", () => {
  // The velite CLI defaults --strict to false, which overrides `strict: true`
  // in velite.config.ts. Without the flag an article plugin that throws only
  // drops that post, and the site builds without it.
  it("runs velite in strict mode so an author error stops the build", () => {
    expect(pkg.scripts.content).toMatch(/^velite build\b.*--strict\b/);
  });
});
