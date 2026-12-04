import { describe, it, expect } from "vitest";
import { rehypeMarginNotes } from "./margin-notes";
import { dom, run } from "./test-utils";

// What remark-gfm emits for "Text[^1]." plus "[^1]: The note."
const gfm = (note: string, ref = "1") => `
<p>Text with a note<sup><a href="#user-content-fn-${ref}" id="user-content-fnref-${ref}" data-footnote-ref aria-describedby="footnote-label">${ref}</a></sup>.</p>
<p>Next paragraph.</p>
<section data-footnotes class="footnotes"><h2 class="sr-only" id="footnote-label">Footnotes</h2>
<ol><li id="user-content-fn-${ref}"><p>${note} <a href="#user-content-fnref-${ref}" data-footnote-backref aria-label="Back to reference ${ref}" class="data-footnote-backref">↩</a></p></li></ol></section>`;

describe("rehypeMarginNotes", () => {
  it("puts a float copy beside the reference and an inline copy after the paragraph", () => {
    const out = dom(run(gfm("The note."), rehypeMarginNotes));
    const p = out.querySelector("p")!;
    const float = p.querySelector(".mnote-float")!;
    expect(float.textContent).toBe("1 The note.");
    expect(float.previousElementSibling!.tagName).toBe("SUP");
    const inline = p.nextElementSibling!;
    expect(inline.matches("aside.mnote-inline")).toBe(true);
    expect(inline.id).toBe("note-1");
    expect(inline.textContent).toBe("1 The note.");
    expect(inline.nextElementSibling!.textContent).toBe("Next paragraph.");
  });

  it("points the reference at the note and drops the footnote list and back-link", () => {
    const out = dom(run(gfm("The note."), rehypeMarginNotes));
    expect(out.querySelector("sup a")!.getAttribute("href")).toBe("#note-1");
    expect(out.querySelector("section.footnotes")).toBeNull();
    expect(out.querySelector("[data-footnote-backref]")).toBeNull();
  });

  it("keeps inline markup in the note", () => {
    const out = dom(run(gfm('See <a href="https://example.com">the spec</a>.'), rehypeMarginNotes));
    expect(out.querySelector(".mnote-inline a")!.getAttribute("href")).toBe("https://example.com");
  });

  it("refuses a note over 40 words", () => {
    const long = Array.from({ length: 41 }, () => "word").join(" ");
    expect(() => run(gfm(long), rehypeMarginNotes)).toThrow(/41 words/);
  });

  it("does nothing without footnotes", () => {
    expect(run("<p>Plain.</p>", rehypeMarginNotes)).toBe("<p>Plain.</p>");
  });
});
