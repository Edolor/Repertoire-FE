import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { AssistantAnswer } from "./AssistantAnswer";

describe("AssistantAnswer", () => {
  it("shows numbered lists as lists, keeping their numbers across blank lines", () => {
    const { container } = render(<AssistantAnswer text={"Three:\n1. **Inlet**: a\n2. Reelkit\n\n3) Namebreeder"} />);
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Inlet: a", "Reelkit", "Namebreeder"]);
    expect([...container.querySelectorAll("ol")].map((ol) => ol.start)).toEqual([1, 3]);
  });

  it("keeps bullets and numbers apart, and leaves a year at the start of a line alone", () => {
    const { container } = render(<AssistantAnswer text={"- a\n1. b\n2025. It shipped"} />);
    expect([...container.querySelectorAll("ul, ol")].map((l) => l.tagName)).toEqual(["UL", "OL"]);
    expect(screen.getByText("2025. It shipped").tagName).toBe("P");
  });
});
