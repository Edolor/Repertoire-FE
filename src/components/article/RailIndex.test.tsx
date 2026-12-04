import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { RailIndex } from "./RailIndex";
import { stage } from "./spy-test-utils";

const sections = [
  { id: "setup", title: "The setup" },
  { id: "result", title: "What changed" },
  { id: "limits", title: "Where it stops" },
];
const figures = [
  { id: "fig-1", label: "Fig 1", title: "Cost per run" },
  { id: "table-1", label: "Table 1", title: "Answer key" },
];

const row = (name: string) => screen.getByRole("link", { name: new RegExp(name) });
const current = () =>
  screen
    .getAllByRole("link")
    .filter((a) => a.getAttribute("aria-current") === "location")
    .map((a) => a.textContent);

let page: ReturnType<typeof stage>;
beforeEach(() => {
  page = stage(sections.map((s) => s.id));
});
afterEach(() => page.cleanup());

describe("RailIndex", () => {
  it("lists every section with a two-digit numeral", () => {
    render(<RailIndex sections={sections} />);
    expect(screen.getAllByRole("link").map((a) => a.textContent)).toEqual([
      "01The setup",
      "02What changed",
      "03Where it stops",
    ]);
  });

  it("marks nothing before the first heading reaches the line", () => {
    render(<RailIndex sections={sections} />);
    page.scrollTo({ setup: 400, result: 1200, limits: 2000 });
    expect(current()).toEqual([]);
  });

  it("marks the last heading that has passed the line as the reader scrolls", () => {
    render(<RailIndex sections={sections} />);
    page.scrollTo({ setup: 100, result: 900, limits: 1700 });
    expect(current()).toEqual(["01The setup"]);
    expect(row("The setup")).toHaveClass("is-active");

    page.scrollTo({ setup: -700, result: 120, limits: 900 });
    expect(current()).toEqual(["02What changed"]);
    expect(row("The setup")).not.toHaveClass("is-active");

    // Scrolling back up hands the mark back.
    page.scrollTo({ setup: 60, result: 860, limits: 1660 });
    expect(current()).toEqual(["01The setup"]);
  });

  it("marks the last section once the page cannot scroll further", () => {
    render(<RailIndex sections={sections} />);
    page.scrollTo({ setup: -900, result: 40, limits: 500 }, { end: true });
    expect(current()).toEqual(["03Where it stops"]);
  });

  it("shows the Figures group only when there are two or more figures", () => {
    const { rerender } = render(<RailIndex sections={sections} figures={figures.slice(0, 1)} />);
    expect(screen.queryByText("Figures")).toBeNull();
    rerender(<RailIndex sections={sections} figures={figures} />);
    expect(screen.getByText("Figures")).toBeInTheDocument();
    expect(row("Cost per run")).toHaveAttribute("href", "#fig-1");
  });

  it("jumps to a section on click without a native hash jump", () => {
    const into = vi.fn();
    document.getElementById("result")!.scrollIntoView = into;
    render(<RailIndex sections={sections} />);
    const click = fireEvent.click(row("What changed"));
    expect(click).toBe(false); // default prevented
    expect(into).toHaveBeenCalledOnce();
    expect(window.location.hash).toBe("#result");
    expect(document.activeElement?.id).toBe("result");
  });

  it("leaves modified clicks to the browser", () => {
    render(<RailIndex sections={sections} />);
    expect(fireEvent.click(row("What changed"), { metaKey: true })).toBe(true);
  });

  it("prints the date line when given one", () => {
    render(<RailIndex sections={sections} dateLabel="Updated" date="December 3, 2026" />);
    expect(screen.getByText("Updated December 3, 2026")).toBeInTheDocument();
  });
});
