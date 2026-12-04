import { describe, it, expect } from "vitest";
import { rehypeCallouts } from "./callouts";
import { dom, run } from "./test-utils";

const quote = (marker: string, body = "Body text.") => `<blockquote>\n<p>${marker}\n${body}</p>\n</blockquote>`;

describe("rehypeCallouts", () => {
  it("turns [!NOTE] into a note with an info icon and label", () => {
    const out = dom(run(quote("[!NOTE]"), rehypeCallouts));
    const aside = out.querySelector("aside.callout")!;
    expect(aside.classList.contains("callout-note")).toBe(true);
    expect(aside.getAttribute("role")).toBe("note");
    expect(aside.querySelector(".callout-label")!.textContent).toBe("Note");
    expect(aside.querySelector("svg.icon-info")).not.toBeNull();
    expect(aside.querySelector(".callout-body")!.textContent).toBe("Body text.");
    expect(out.querySelector("blockquote")).toBeNull();
  });

  it("treats [!CAVEAT] and [!WARNING] as a caveat", () => {
    for (const m of ["[!CAVEAT]", "[!WARNING]", "[!caveat]"]) {
      const aside = dom(run(quote(m), rehypeCallouts)).querySelector("aside")!;
      expect(aside.classList.contains("callout-caveat")).toBe(true);
      expect(aside.querySelector("svg.icon-triangle-alert")).not.toBeNull();
      expect(aside.querySelector(".callout-label")!.textContent).toBe("Caveat");
    }
  });

  it("uses text after the marker as the label", () => {
    const aside = dom(run(quote("[!CAVEAT] Limitation"), rehypeCallouts)).querySelector("aside")!;
    expect(aside.getAttribute("aria-label")).toBe("Limitation");
    expect(aside.querySelector(".callout-label")!.textContent).toBe("Limitation");
  });

  it("drops a marker paragraph that holds nothing else", () => {
    const html = "<blockquote><p>[!NOTE]</p><p>Second paragraph.</p></blockquote>";
    const body = dom(run(html, rehypeCallouts)).querySelector(".callout-body")!;
    expect(body.querySelectorAll("p")).toHaveLength(1);
    expect(body.textContent).toBe("Second paragraph.");
  });

  it("keeps a plain blockquote a quote", () => {
    const out = dom(run("<blockquote><p>Just a quote.</p></blockquote>", rehypeCallouts));
    expect(out.querySelector("blockquote")).not.toBeNull();
    expect(out.querySelector("aside")).toBeNull();
  });

  it("stops the build on an alert type it does not know", () => {
    expect(() => run(quote("[!TIP]"), rehypeCallouts)).toThrow(
      "Unknown callout [!TIP]: use [!NOTE], [!CAVEAT] or [!WARNING].",
    );
    expect(() => run(quote("[!important] Read this"), rehypeCallouts)).toThrow(/Unknown callout \[!important\]/);
    // Brackets later in a quote are only text.
    expect(() => run(quote("As the docs say, [!TIP] marks a tip."), rehypeCallouts)).not.toThrow();
  });

  it("allows two callouts in one piece", () => {
    const two = [quote("[!NOTE]"), quote("[!CAVEAT]")].join("\n");
    expect(dom(run(two, rehypeCallouts)).querySelectorAll("aside.callout")).toHaveLength(2);
  });

  it("refuses a third callout in one piece", () => {
    const three = [quote("[!NOTE]"), quote("[!CAVEAT]"), quote("[!NOTE]")].join("\n");
    expect(() => run(three, rehypeCallouts)).toThrow(/More than 2 callouts/);
  });
});
