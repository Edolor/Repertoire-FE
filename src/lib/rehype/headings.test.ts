import { describe, it, expect } from "vitest";
import { rehypeHeadings } from "./headings";
import { dom, run } from "./test-utils";

describe("rehypeHeadings", () => {
  it("gives H2 and H3 slug ids and a copy-link anchor beside them", () => {
    const out = dom(run("<h2>Cost per run, in dollars</h2><h3>Why ADK costs more</h3>", rehypeHeadings));
    const h2 = out.querySelector("h2")!;
    expect(h2.id).toBe("cost-per-run-in-dollars");
    expect(out.querySelector("h3")!.id).toBe("why-adk-costs-more");
    const wrap = h2.parentElement!;
    expect(wrap.className).toBe("hd hd-2");
    const a = wrap.querySelector("a.hd-anchor")!;
    expect(a.getAttribute("href")).toBe("#cost-per-run-in-dollars");
    expect(a.getAttribute("aria-label")).toContain("Cost per run, in dollars");
    // The link sits beside the heading, so it is not part of its name.
    expect(h2.textContent).toBe("Cost per run, in dollars");
  });

  it("never reuses an id, including ones already in the body", () => {
    const out = dom(run('<p id="results">x</p><h2>Results</h2><h2>Results</h2>', rehypeHeadings));
    expect([...out.querySelectorAll("h2")].map((h) => h.id)).toEqual(["results-2", "results-3"]);
  });

  it("never takes an id the page around the article already uses", () => {
    const titles = ["Main", "Gallery", "Rail figures", "About", "Contact", "Writing", "Selected work"];
    const out = dom(run(titles.map((t) => `<h2>${t}</h2>`).join(""), rehypeHeadings));
    expect([...out.querySelectorAll("h2")].map((h) => h.id)).toEqual([
      "main-2",
      "gallery-2",
      "rail-figures-2",
      "about-2",
      "contact-2",
      "writing-2",
      "selected-work-2",
    ]);
  });

  it("keeps an id the author set and never hands it to another heading", () => {
    const out = dom(run('<h2 id="custom">Title</h2><h3>Custom</h3>', rehypeHeadings));
    expect(out.querySelector("h2")!.id).toBe("custom");
    expect(out.querySelector("h3")!.id).toBe("custom-2");
    expect(out.querySelector("h3")!.parentElement!.className).toBe("hd hd-3");
  });

  it("falls back to a generic id when the title has no letters or digits", () => {
    const out = dom(run("<h2>!?</h2><h2>…</h2>", rehypeHeadings));
    expect([...out.querySelectorAll("h2")].map((h) => h.id)).toEqual(["section", "section-2"]);
  });

  it("leaves H4 alone", () => {
    const out = dom(run("<h4>Label</h4>", rehypeHeadings));
    expect(out.querySelector("h4")!.id).toBe("");
    expect(out.querySelector(".hd")).toBeNull();
  });
});
