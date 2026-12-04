import { describe, it, expect } from "vitest";
import { rehypeTakeaways } from "./takeaways";
import { dom, run } from "./test-utils";

describe("rehypeTakeaways", () => {
  it("marks the list under a Key takeaways heading", () => {
    const out = dom(run("<h2>Key takeaways</h2>\n<ul><li>One</li><li>Two</li></ul>", rehypeTakeaways));
    expect(out.querySelector("ul")!.classList.contains("takeaways")).toBe(true);
  });

  it("leaves lists under other headings alone", () => {
    const out = dom(run("<h2>Results</h2><ul><li>One</li></ul>", rehypeTakeaways));
    expect(out.querySelector("ul")!.className).toBe("");
  });

  it("matches the heading text exactly, in any case", () => {
    const near = dom(run("<h2>Key takeaways from week one</h2><ul><li>One</li></ul>", rehypeTakeaways));
    expect(near.querySelector("ul")!.className).toBe("");
    const caps = dom(run("<h2>KEY TAKEAWAYS</h2><ol><li>One</li></ol>", rehypeTakeaways));
    expect(caps.querySelector("ol")!.className).toBe("takeaways");
  });

  it("needs the list to follow the heading directly", () => {
    const out = dom(run("<h2>Key takeaways</h2><p>Intro.</p><ul><li>One</li></ul>", rehypeTakeaways));
    expect(out.querySelector(".takeaways, .takeaways-heading")).toBeNull();
  });
});
