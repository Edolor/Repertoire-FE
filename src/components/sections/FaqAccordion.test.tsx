import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { FaqAccordion } from "./FaqAccordion";

const items = [
  { q: "First question?", a: "First answer." },
  { q: "Second question?", a: "Second answer." },
];

describe("FaqAccordion", () => {
  it("opens the first item by default and wires each button to its panel", () => {
    render(<FaqAccordion items={items} />);
    const [first, second] = screen.getAllByRole("button");
    expect(first).toHaveAttribute("aria-expanded", "true");
    expect(second).toHaveAttribute("aria-expanded", "false");
    const panel = document.getElementById(first.getAttribute("aria-controls")!);
    expect(panel).toHaveTextContent("First answer.");
    expect(panel).toHaveAttribute("aria-labelledby", first.id);
  });

  it("keeps closed answers in the DOM and toggles on click", () => {
    render(<FaqAccordion items={items} />);
    expect(screen.getByText("Second answer.")).toBeInTheDocument();
    const second = screen.getByRole("button", { name: /Second question/ });
    fireEvent.click(second);
    expect(second).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(second);
    expect(second).toHaveAttribute("aria-expanded", "false");
  });
});
