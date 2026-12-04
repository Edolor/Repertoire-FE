import { describe, it, expect } from "vitest";
import { posts } from "#content";
import { plainText } from "@/lib/article-outline";

// Words that carry no claim of their own, left out of the comparison.
const STOP = new Set(
  ("a an the and or but of to in on at for with by from as is are was were be been it its this that these those " +
    "i my me we our you your into than then so if not no can has have had do does did which what who how when " +
    "where why all any each some such one own same other more most very also only just there their them they " +
    "about over under between after before while out up down off here both too will would should").split(" "),
);
const words = (s: string) => (s.toLowerCase().match(/[a-z0-9][a-z0-9'-]*/g) ?? []).filter((w) => !STOP.has(w));

describe("post deks", () => {
  // A post with no italic opener shows its description as the dek, right
  // above the first paragraph; it should add to that paragraph, not repeat it.
  it("does not restate the opening paragraph when the description is the dek", () => {
    const shown = posts.filter((p) => !p.draft && p.dek === p.description);
    expect(shown.length).toBeGreaterThan(0);
    for (const p of shown) {
      const first = plainText(/<p>([\s\S]*?)<\/p>/.exec(p.body)?.[1] ?? "");
      const opening = new Set(words(first));
      const dek = words(p.dek);
      const share = dek.filter((w) => opening.has(w)).length / dek.length;
      expect(share, `${p.slug}: ${Math.round(share * 100)}% of the dek's words recur in paragraph 1`).toBeLessThanOrEqual(0.5);
    }
  });
});
