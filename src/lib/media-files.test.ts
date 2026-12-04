import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..", "..");
const mediaDir = join(root, "public", "media", "work");
const contentDir = join(root, "src", "content");

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? files(join(dir, d.name)) : [join(dir, d.name)],
  );
}

describe("case-study clips", () => {
  // WorkMedia plays one src per item, so a second encoding of a clip is
  // never fetched; it only adds weight to the repo and the deploy.
  it("are all referenced by some piece of content", () => {
    const said = files(contentDir)
      .filter((f) => f.endsWith(".mdx"))
      .map((f) => readFileSync(f, "utf8"))
      .join("\n");
    const unused = files(mediaDir)
      .filter((f) => /\.(mp4|webm)$/.test(f))
      .map((f) => f.slice(join(root, "public").length).split("\\").join("/"))
      .filter((url) => !said.includes(url));
    expect(unused).toEqual([]);
  });
});
