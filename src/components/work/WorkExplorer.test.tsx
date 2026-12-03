import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { WorkExplorer } from "@/components/work/WorkExplorer";

const base = {
  client: "Personal project",
  locked: false,
  outcome: "It works.",
  tags: [],
};

const items = [
  { ...base, slug: "a", permalink: "/work/a", title: "Agent one", summary: "s", kind: "agents" as const },
  { ...base, slug: "b", permalink: "/work/b", title: "Agent two", summary: "s", kind: "agents" as const },
  { ...base, slug: "c", permalink: "/work/c", title: "Old shop", summary: "s", kind: "earlier" as const },
];

describe("WorkExplorer", () => {
  it("shows every project by default with per-kind counts", () => {
    render(<WorkExplorer items={items} />);
    expect(screen.getAllByRole("article")).toHaveLength(3);
    expect(screen.getByRole("button", { name: /All 3/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Agents & MCP 2/ })).toBeInTheDocument();
  });

  it("omits chips for kinds with no projects", () => {
    render(<WorkExplorer items={items} />);
    expect(screen.queryByRole("button", { name: /3D/ })).not.toBeInTheDocument();
  });

  it("narrows the grid to one kind and back", () => {
    render(<WorkExplorer items={items} />);
    fireEvent.click(screen.getByRole("button", { name: /Earlier work/ }));
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByText("Old shop")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /All/ }));
    expect(screen.getAllByRole("article")).toHaveLength(3);
  });

  it("leaves flagships out of the unfiltered view when they are shown above", () => {
    const withFlagship = [{ ...items[0], featured: true }, items[1], items[2]];
    render(<WorkExplorer items={withFlagship} featuredAbove />);
    expect(screen.getByRole("button", { name: /Everything else 2/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("Agent one")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Agents & MCP 2/ }));
    expect(screen.getByText("Agent one")).toBeInTheDocument();
  });
});
