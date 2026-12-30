import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CountedVisitOnly } from "./CountedVisitOnly";

describe("CountedVisitOnly", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    delete (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl;
  });

  it("shows its children for an ordinary top-level visit", () => {
    render(<CountedVisitOnly>loaded</CountedVisitOnly>);
    expect(screen.getByText("loaded")).toBeInTheDocument();
  });

  it("shows nothing inside a frame", () => {
    vi.spyOn(window, "top", "get").mockReturnValue({} as Window);
    render(<CountedVisitOnly>loaded</CountedVisitOnly>);
    expect(screen.queryByText("loaded")).not.toBeInTheDocument();
  });

  it("shows nothing when the browser sends Global Privacy Control", () => {
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true, configurable: true });
    render(<CountedVisitOnly>loaded</CountedVisitOnly>);
    expect(screen.queryByText("loaded")).not.toBeInTheDocument();
  });
});
