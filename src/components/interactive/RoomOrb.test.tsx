import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("@/components/os/OsModeContext", () => ({
  useOsMode: () => ({ active: false }),
}));

import { DIVE_MS, ORB_QUERY, RoomOrb, leavePage } from "./RoomOrb";
import { ROOM_URL } from "@/content/site";

// A screen that is `width` wide with a fine or coarse pointer.
function screenIs(width: number, pointer: "fine" | "coarse") {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === ORB_QUERY ? width >= 1280 && pointer === "fine" : false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

const orb = () => screen.queryByRole("link", { name: "Enter my 3D reading room" });

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} unobserve() {} });
});
afterEach(() => vi.useRealTimers());

describe("RoomOrb", () => {
  it("links to the room in the same tab on a wide screen with a mouse", () => {
    screenIs(1440, "fine");
    render(<RoomOrb />);
    const link = orb();
    expect(link).toHaveAttribute("href", ROOM_URL);
    expect(link).not.toHaveAttribute("target");
  });

  it("renders nothing below 1280px or on a touch screen", () => {
    screenIs(1279, "fine");
    const { unmount } = render(<RoomOrb />);
    expect(orb()).toBeNull();
    unmount();

    screenIs(1440, "coarse");
    render(<RoomOrb />);
    expect(orb()).toBeNull();
  });

  it("dives on a plain click, then leaves for the room", () => {
    vi.useFakeTimers();
    const to = vi.spyOn(leavePage, "to").mockImplementation(() => {});
    screenIs(1440, "fine");
    render(<RoomOrb />);
    const link = orb()!;

    // fireEvent returns false when the handler cancelled the default.
    expect(fireEvent.click(link)).toBe(false);
    expect(link).toHaveAttribute("data-diving");
    expect(to).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(DIVE_MS));
    expect(to).toHaveBeenCalledWith(ROOM_URL);
  });

  it("dives on Space as well as Enter", () => {
    vi.useFakeTimers();
    const to = vi.spyOn(leavePage, "to").mockImplementation(() => {});
    screenIs(1440, "fine");
    render(<RoomOrb />);
    fireEvent.keyDown(orb()!, { key: " " });
    act(() => vi.advanceTimersByTime(DIVE_MS));
    expect(to).toHaveBeenCalledTimes(1);
  });

  it("leaves modifier clicks to the browser, with no dive", () => {
    vi.useFakeTimers();
    const to = vi.spyOn(leavePage, "to").mockImplementation(() => {});
    screenIs(1440, "fine");
    render(<RoomOrb />);
    const link = orb()!;
    // Record whether the orb cancelled each click, then stop jsdom from
    // trying to follow the link itself.
    const cancelled: boolean[] = [];
    const watch = (e: MouseEvent) => {
      cancelled.push(e.defaultPrevented);
      e.preventDefault();
    };
    document.addEventListener("click", watch);
    for (const mod of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }]) fireEvent.click(link, mod);
    document.removeEventListener("click", watch);
    expect(cancelled).toEqual([false, false, false]);
    act(() => vi.advanceTimersByTime(DIVE_MS * 2));
    expect(link).not.toHaveAttribute("data-diving");
    expect(to).not.toHaveBeenCalled();
  });
});
