import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { HeroHeadline } from "./HeroHeadline";

const text = "I build AI agents that hold up in production.";

describe("HeroHeadline", () => {
  it("names the heading with the full static sentence", () => {
    render(<HeroHeadline text={text} />);
    expect(screen.getByRole("heading", { level: 1, name: text })).toBeInTheDocument();
  });

  it("starts on the sentence's own ending and reserves width for every ending", () => {
    const { container } = render(<HeroHeadline text={text} />);
    const visual = container.querySelector("h1 > [aria-hidden]")!;
    const reserved = Array.from(visual.querySelectorAll(".invisible")).map((n) => n.textContent);
    expect(reserved).toEqual(["production.", "evaluation.", "an attack."]);
    expect(visual.textContent).toContain("hold up in");
  });
});
