import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ScrollToTop } from "./ScrollToTop";

vi.mock("@/lib/lenis", () => ({ getLenis: () => null, wakeLenis: () => {} }));

const scrollTo = (y: number) =>
  act(() => {
    Object.defineProperty(window, "scrollY", { configurable: true, value: y });
    window.dispatchEvent(new Event("scroll"));
  });

afterEach(() => {
  Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
});

describe("ScrollToTop", () => {
  it("moves focus to the top of the content, so it never stays on the button once it hides", () => {
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => (cb(0), 0));
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const main = document.createElement("main");
    main.id = "main";
    document.body.appendChild(main);
    const focus = vi.spyOn(main, "focus");
    render(<ScrollToTop />);
    scrollTo(2000);
    const button = screen.getByRole("button", { name: "Scroll to top" });
    button.focus();

    fireEvent.click(button);
    expect(main).toHaveFocus();
    expect(main).toHaveAttribute("tabindex", "-1");
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });

    scrollTo(0);
    expect(button).toHaveAttribute("aria-hidden", "true");
    expect(button).not.toHaveFocus();
    main.remove();
  });
});
