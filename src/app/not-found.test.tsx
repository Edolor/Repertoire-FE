import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => "/work/reelkt",
  useRouter: () => ({ push: () => {}, prefetch: () => {} }),
}));
// The orb is WebGL and the dock talks to the live assistant; neither has anything to
// say about the 404 and jsdom can run neither.
vi.mock("@/components/interactive/RoomOrb", () => ({ RoomOrb: () => null }));
vi.mock("@/components/interactive/AssistantDock", () => ({
  AssistantDock: ({ canSummarise = true }) => <i data-testid="chat" data-summarise={String(canSummarise)} />,
}));
// Lenis measures the page with ResizeObserver, which jsdom lacks.
vi.mock("@/components/primitives/SmoothScroll", () => ({ SmoothScroll: () => null }));

import NotFound, { metadata } from "./not-found";

describe("not-found page", () => {
  it("renders inside the site header and footer", () => {
    render(<NotFound />);
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Primary" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("id", "main");
  });

  it("has one h1 and suggests the page the typo meant", () => {
    render(<NotFound />);
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent("This path doesn't resolve.");
    const list = screen.getByRole("heading", { name: /did you mean/i }).closest("section")!;
    expect(within(list).getAllByRole("link")[0]).toHaveAttribute("href", "/work/reelkit");
  });

  it("puts the requested path, encoded, in the report link subject", () => {
    render(<NotFound />);
    const report = screen.getByRole("link", { name: /report a broken link/i });
    expect(report.getAttribute("href")).toBe(
      "mailto:me@aghoghomena.com?subject=Broken%20link%3A%20%2Fwork%2Freelkt",
    );
  });

  it("keeps the chat, without an offer to sum the page up", () => {
    render(<NotFound />);
    expect(screen.getByTestId("chat")).toHaveAttribute("data-summarise", "false");
  });

  it("keeps the page out of the index", () => {
    expect(metadata.title).toBe("Page not found");
    expect(metadata.robots).toMatchObject({ index: false });
  });
});
