import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { LiveFrame } from "@/components/work/LiveFrame";

const item = {
  src: "/live/demo/index.html",
  poster: "/media/work/demo/poster.webp",
  alt: "An animated walkthrough of the demo",
  aspect: "4/3",
};

// Every observed box reports itself as on screen straight away.
class NearIO {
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

function setup({ width = 800, reduce = false } = {}) {
  vi.stubGlobal("IntersectionObserver", NearIO);
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: reduce && q === "(prefers-reduced-motion: reduce)",
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  window.matchMedia = globalThis.matchMedia;
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(width);
}

describe("LiveFrame", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("mounts a sandboxed, titled, lazy iframe once near the viewport", () => {
    setup();
    const { container } = render(<LiveFrame item={item} />);
    const frame = container.querySelector("iframe")!;
    expect(frame).not.toBeNull();
    expect(frame.getAttribute("sandbox")).toBe("allow-scripts");
    expect(frame.getAttribute("loading")).toBe("lazy");
    expect(frame.getAttribute("title")).toBe(item.alt);
    expect(frame.getAttribute("src")).toBe(item.src);
  });

  it("keeps the poster up until the page loads, then hides it", () => {
    setup();
    const { container } = render(<LiveFrame item={item} />);
    expect(screen.getByAltText(item.alt)).toBeVisible();
    fireEvent.load(container.querySelector("iframe")!);
    expect(container.querySelector("img")).toHaveClass("invisible");
  });

  it("does not mount while it sits behind another carousel slide", () => {
    setup();
    const { container } = render(<LiveFrame item={item} active={false} />);
    expect(container.querySelector("iframe")).toBeNull();
  });

  it("shows only the poster under reduced motion, with a button to start it", () => {
    setup({ reduce: true });
    const { container } = render(<LiveFrame item={item} />);
    expect(container.querySelector("iframe")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Run the live page" }));
    expect(container.querySelector("iframe")).not.toBeNull();
  });

  it("links to the page instead of framing it on a narrow screen", () => {
    setup({ width: 350 });
    const { container } = render(<LiveFrame item={item} />);
    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.getByRole("link", { name: /open the live page/i })).toHaveAttribute("href", item.src);
  });
  it("swaps between link and frame when the box is resized across the line", () => {
    let resized: () => void = () => {};
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(cb: () => void) {
          resized = cb;
        }
        observe() {}
        disconnect() {}
      },
    );
    setup({ width: 350 });
    const { container } = render(<LiveFrame item={item} />);
    expect(container.querySelector("iframe")).toBeNull();

    // Turned sideways: wide enough for the frame.
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(800);
    act(() => resized());
    expect(container.querySelector("iframe")).not.toBeNull();
    expect(screen.queryByRole("link", { name: /open the live page/i })).toBeNull();

    // And back: the cramped frame gives way to the link again.
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(350);
    act(() => resized());
    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.getByRole("link", { name: /open the live page/i })).toBeTruthy();
  });
});
