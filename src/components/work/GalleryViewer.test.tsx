import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { GalleryViewer, thumbOf } from "@/components/work/GalleryViewer";

const items = [
  { src: "/media/work/t/one.webp", alt: "First screen", caption: "One" },
  { src: "/media/work/t/two.mp4", poster: "/media/work/t/two.webp", alt: "A clip", caption: "Two" },
  { src: "/media/work/t/three.webp", alt: "Third screen", caption: "Three" },
];

class IO {
  constructor(private cb: IntersectionObserverCallback) {}
  observe(el: Element) {
    this.cb([{ isIntersecting: true, target: el } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

const shown = () =>
  screen.getAllByRole("group", { hidden: true }).findIndex((g) => !g.getAttribute("aria-hidden"));

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", IO);
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }));
  window.matchMedia = globalThis.matchMedia;
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});

describe("GalleryViewer", () => {
  it("shows one screen at a time and steps with the arrow buttons, wrapping at the ends", () => {
    render(<GalleryViewer items={items} />);
    expect(shown()).toBe(0);
    expect(screen.getByText("One")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next screen" }));
    expect(shown()).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Previous screen" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous screen" }));
    expect(shown()).toBe(2);
    expect(screen.getByText("Three")).toBeTruthy();
  });

  it("jumps to a screen from its thumbnail and marks it current", () => {
    render(<GalleryViewer items={items} />);
    const thumb = screen.getByRole("button", { name: /Screen 3: Three/ });
    fireEvent.click(thumb);
    expect(shown()).toBe(2);
    expect(thumb.getAttribute("aria-current")).toBe("true");
  });

  it("steps with the arrow keys and never moves on by itself", () => {
    vi.useFakeTimers();
    render(<GalleryViewer items={items} />);
    vi.advanceTimersByTime(60_000);
    expect(shown()).toBe(0);
    fireEvent.keyDown(screen.getByRole("region", { name: "Screens" }), { key: "ArrowRight" });
    expect(shown()).toBe(1);
    fireEvent.keyDown(screen.getByRole("region", { name: "Screens" }), { key: "End" });
    expect(shown()).toBe(2);
    vi.useRealTimers();
  });

  it("uses a clip's poster as its thumbnail", () => {
    expect(thumbOf(items[1])).toBe("/media/work/t/two.webp");
    expect(thumbOf(items[0])).toBe("/media/work/t/one.webp");
  });

  it("shows a single screen without arrows or thumbnails", () => {
    render(<GalleryViewer items={[items[0]]} />);
    expect(screen.queryByRole("button", { name: "Next screen" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Screen 1/ })).toBeNull();
  });
});
