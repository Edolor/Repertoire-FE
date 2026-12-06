import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TopWindowOnly } from "./TopWindowOnly";

describe("TopWindowOnly", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("shows its children in a top-level page", () => {
    render(<TopWindowOnly>loaded</TopWindowOnly>);
    expect(screen.getByText("loaded")).toBeInTheDocument();
  });

  it("shows nothing inside a frame", () => {
    vi.spyOn(window, "top", "get").mockReturnValue({} as Window);
    render(<TopWindowOnly>loaded</TopWindowOnly>);
    expect(screen.queryByText("loaded")).not.toBeInTheDocument();
  });
});
