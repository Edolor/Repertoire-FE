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

  it("accepts a note of exactly 40 words and refuses one of 41", () => {
    const words = (n: number) => Array.from({ length: n }, () => "word").join(" ");
    expect(() => run(gfm(words(40)), rehypeMarginNotes)).not.toThrow();
    expect(() => run(gfm(words(41)), rehypeMarginNotes)).toThrow(/41 words/);
  });

  it("keeps two notes in one paragraph in reference order", () => {
    const ref = (n: string) =>
      `<sup><a href="#user-content-fn-${n}" id="user-content-fnref-${n}" data-footnote-ref>${n}</a></sup>`;
    const item = (n: string, note: string) =>
      `<li id="user-content-fn-${n}"><p>${note} <a href="#user-content-fnref-${n}" data-footnote-backref>↩</a></p></li>`;
    const html =
      `<p>First${ref("1")} and second${ref("2")}.</p><p>After.</p>` +
      `<section data-footnotes class="footnotes"><ol>${item("1", "One.")}${item("2", "Two.")}</ol></section>`;
    const out = dom(run(html, rehypeMarginNotes));
    expect([...out.querySelectorAll(".mnote-float")].map((n) => n.textContent)).toEqual(["1 One.", "2 Two."]);
    // The inline copies follow the paragraph, before the next block.
    expect([...out.children].map((c) => c.id || c.textContent)).toEqual([
      "First11 One. and second22 Two..",
      "note-1",
      "note-2",
      "After.",
    ]);
  });

  it("joins a note's paragraphs with a space", () => {
    const html = gfm("First part.").replace("<p>First part.", "<p>First part.</p><p>Second part.");
    expect(dom(run(html, rehypeMarginNotes)).querySelector(".mnote-inline")!.textContent).toBe(
      "1 First part. Second part.",
    );
  });

  it("gives a note referenced from a list item both copies, the inline one after the list", () => {
    const html = gfm("The note.").replace(/<p>(Text with a note.*?)<\/p>/s, "<ul><li>$1</li></ul>");
    const out = dom(run(html, rehypeMarginNotes));
    expect(out.querySelector("li .mnote-float")!.textContent).toBe("1 The note.");
    expect(out.querySelector("ul")!.nextElementSibling!.id).toBe("note-1");
  });

  it("stops the build when a reference cannot be placed or has no note", () => {
    const loose = gfm("The note.").replace(/<sup>(<a .*?<\/a>)<\/sup>/s, "$1");
    expect(() => run(loose, rehypeMarginNotes)).toThrow(
      /Footnote reference 1 cannot be placed: put it inside running text \(a paragraph or a list item\)\./,
    );
    const orphan = gfm("The note.").replace('<li id="user-content-fn-1">', '<li id="user-content-fn-9">');
    expect(() => run(orphan, rehypeMarginNotes)).toThrow(/Footnote reference 1 has no note/);
  });

  it("stops the build when a reference sits in a heading, a table or a quote", () => {
    const inside = (open: string, close: string) =>
      gfm("The note.").replace(/<p>(Text with a note.*?)<\/p>/s, `${open}$1${close}`);
    expect(() => run(inside("<h2>", "</h2>"), rehypeMarginNotes)).toThrow(
      /Footnote reference 1 is in a heading \("Text with a note\."\)\. Cite notes only from a paragraph or a list item\./,
    );
    expect(() =>
      run(inside("<table><tbody><tr><td>", "</td></tr></tbody></table>"), rehypeMarginNotes),
    ).toThrow(/Footnote reference 1 is in a table cell \("Text with a note\."\)/);
    expect(() => run(inside("<blockquote><p>", "</p></blockquote>"), rehypeMarginNotes)).toThrow(
      /Footnote reference 1 is in a quote/,
    );
    // A callout has already become an aside by the time notes run.
    expect(() =>
      run(
        inside('<aside class="callout"><p class="callout-label">Note</p><div class="callout-body"><p>', "</p></div></aside>"),
        rehypeMarginNotes,
      ),
    ).toThrow(/Footnote reference 1 is in a callout \("Text with a note\."\)/);
    // A list item inside a quote is still a quote.
    expect(() => run(inside("<blockquote><ul><li>", "</li></ul></blockquote>"), rehypeMarginNotes)).toThrow(
      /is in a quote/,
    );
  });

  it("stops the build when one note is cited twice", () => {
    // remark-gfm gives the second citation of [^1] the id fnref-1-2 and the same number.
    const html = gfm("The note.").replace(
      "</p>\n<p>Next paragraph.",
      ' again<sup><a href="#user-content-fn-1" id="user-content-fnref-1-2" data-footnote-ref>1</a></sup>.</p>\n<p>Next paragraph.',
    );
    expect(html).toContain("fnref-1-2");
    expect(() => run(html, rehypeMarginNotes)).toThrow("Footnote 1 is cited more than once; cite each note once.");
  });

  it("does nothing without footnotes", () => {
    expect(run("<p>Plain.</p>", rehypeMarginNotes)).toBe("<p>Plain.</p>");
  });
});
