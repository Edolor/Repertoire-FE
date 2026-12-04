import { describe, it, expect } from "vitest";
import { parseFlowDirective, rehypeFlow, wrap } from "./flow";
import { dom, run } from "./test-utils";

const list =
  "<ul><li>Training data: Poisoned data</li><li>Model</li><li>One input: Perturbed input</li></ul>" +
  '<p>{flow title="Where each family acts" caption="Read in order."}</p>';

describe("parseFlowDirective", () => {
  it("reads the title and caption", () => {
    expect(parseFlowDirective('{flow title="A" caption="B."}')).toEqual({ title: "A", caption: "B." });
    expect(parseFlowDirective('{flow title="A"}')).toEqual({ title: "A", caption: undefined });
  });

  it("ignores other lines and needs a title", () => {
    expect(parseFlowDirective("{chart=bar}")).toBeNull();
    expect(parseFlowDirective("Just a sentence.")).toBeNull();
    expect(() => parseFlowDirective("{flow}")).toThrow(/needs a title/);
  });
});

describe("wrap", () => {
  it("keeps short text on one line", () => {
    expect(wrap("Model")).toEqual(["Model"]);
    expect(wrap("Unbreakableword_longer")).toEqual(["Unbreakableword_longer"]);
  });

  it("splits long text at the space that keeps the longer line shortest", () => {
    expect(wrap("Text the model reads")).toEqual(["Text the", "model reads"]);
  });
});

describe("rehypeFlow", () => {
  it("turns the list and directive into a figure with two drawings and a caption", () => {
    const out = dom(run(list, rehypeFlow));
    expect(out.querySelector("ul")).toBeNull();
    expect(out.querySelector("p")).toBeNull();
    const fig = out.querySelector("figure.flow")!;
    expect(fig.querySelector("svg.flow-across")).not.toBeNull();
    expect(fig.querySelector("svg.flow-stacked")).not.toBeNull();
    expect(fig.querySelector("figcaption b")!.textContent).toBe("Where each family acts.");
    expect(fig.querySelector("figcaption")!.textContent).toBe("Where each family acts. Read in order.");
  });

  it("draws one node per point, with names and labels as real text", () => {
    const svg = dom(run(list, rehypeFlow)).querySelector("svg.flow-across")!;
    expect(svg.querySelectorAll("circle.f-node")).toHaveLength(3);
    expect(svg.querySelectorAll("text.f-name")).toHaveLength(3);
    // Only points with a label get a tick and a label.
    expect(svg.querySelectorAll("text.f-label")).toHaveLength(2);
    expect(svg.querySelectorAll("line.f-tick")).toHaveLength(2);
  });

  it("names each drawing for screen readers", () => {
    const svg = dom(run(list, rehypeFlow)).querySelector("svg.flow-stacked")!;
    expect(svg.getAttribute("role")).toBe("img");
    const [title, desc] = svg.getAttribute("aria-labelledby")!.split(" ");
    expect(svg.querySelector(`[id="${title}"]`)!.textContent).toBe("Where each family acts");
    expect(svg.querySelector(`[id="${desc}"]`)!.textContent).toBe(
      "Training data: Poisoned data. Model. One input: Perturbed input.",
    );
  });

  it("leaves a list without a directive alone", () => {
    const out = dom(run("<ul><li>a</li><li>b</li></ul><p>After.</p>", rehypeFlow));
    expect(out.querySelector("ul")).not.toBeNull();
    expect(out.querySelector("figure")).toBeNull();
  });

  it("gives each flow its own ids, so labels never point at another drawing", () => {
    const out = dom(run(list + list, rehypeFlow));
    const labelled = [...out.querySelectorAll("svg")].map((s) => s.getAttribute("aria-labelledby"));
    expect(labelled).toEqual([
      "flow-1-across-title flow-1-across-desc",
      "flow-1-stacked-title flow-1-stacked-desc",
      "flow-2-across-title flow-2-across-desc",
      "flow-2-stacked-title flow-2-stacked-desc",
    ]);
  });

  it("needs the directive right after the list", () => {
    const html = '<ul><li>a</li><li>b</li></ul><p>Between.</p><p>{flow title="X"}</p>';
    expect(dom(run(html, rehypeFlow)).querySelector("figure")).toBeNull();
  });

  it("fails the build on a flow with one point", () => {
    expect(() => run('<ul><li>Only</li></ul><p>{flow title="X"}</p>', rehypeFlow)).toThrow(/at least two/);
  });
});
