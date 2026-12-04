import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { MediaCarousel, SLIDE_MS } from "@/components/work/MediaCarousel";

const stills = [
  { src: "/media/work/t/one.webp", alt: "First screen of the demo", caption: "Ask" },
  { src: "/media/work/t/two.webp", alt: "Second screen of the demo", caption: "Answer" },
  { src: "/media/work/t/three.webp", alt: "Third screen of the demo", caption: "Result" },
];

// IntersectionObserver whose targets all report the same visibility, which a
// test can flip.
let visible = true;
const observers = new Set<{ cb: IntersectionObserverCallback; el?: Element }>();
class TestIO {
  private entry: { cb: IntersectionObserverCallback; el?: Element };
  constructor(cb: IntersectionObserverCallback) {
    this.entry = { cb };
    observers.add(this.entry);
  }
  observe(el: Element) {
    this.entry.el = el;
    this.entry.cb(
      [{ isIntersecting: visible, target: el } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
  unobserve() {}
  disconnect() {
    observers.delete(this.entry);
  }
  takeRecords() {
    return [];
  }
}
function setVisible(v: boolean) {
  visible = v;
  act(() => {
    observers.forEach(({ cb, el }) =>
      cb(
        [{ isIntersecting: v, target: el } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      ),
    );
  });
}

function stubReducedMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: reduce && q === "(prefers-reduced-motion: reduce)",
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  window.matchMedia = globalThis.matchMedia;
}

const step = () => screen.getByText(/^\d+\/\d+$/).textContent;
const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  visible = true;
  observers.clear();
  vi.stubGlobal("IntersectionObserver", TestIO);
  stubReducedMotion(false);
  // jsdom has no media playback.
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
});

describe("MediaCarousel", () => {
  it("shows one slide at a time with its step caption", () => {
    render(<MediaCarousel items={stills} label="Demo" />);
    expect(step()).toBe("1/3");
    expect(screen.getByText("Ask")).toBeInTheDocument();
    const slides = screen.getAllByRole("group", { hidden: true });
    expect(slides.filter((s) => s.getAttribute("aria-hidden") !== "true")).toHaveLength(1);
  });

  it("moves on by itself after the slide time, and wraps round", () => {
    render(<MediaCarousel items={stills} label="Demo" />);
    tick(SLIDE_MS - 100);
    expect(step()).toBe("1/3");
    tick(100);
    expect(step()).toBe("2/3");
    tick(SLIDE_MS);
    expect(step()).toBe("3/3");
    tick(SLIDE_MS);
    expect(step()).toBe("1/3");
  });

  it("holds while hovered and resumes after", () => {
    render(<MediaCarousel items={stills} label="Demo" />);
    const region = screen.getByRole("region", { name: "Demo" });
    fireEvent.mouseEnter(region);
    tick(SLIDE_MS * 3);
    expect(step()).toBe("1/3");
    fireEvent.mouseLeave(region);
    tick(SLIDE_MS);
    expect(step()).toBe("2/3");
  });

  it("holds while focus is inside", () => {
    render(<MediaCarousel items={stills} label="Demo" />);
    fireEvent.focus(screen.getByRole("button", { name: "Next step" }));
    tick(SLIDE_MS * 3);
    expect(step()).toBe("1/3");
  });

  it("holds while off screen", () => {
    visible = false;
    render(<MediaCarousel items={stills} label="Demo" />);
    tick(SLIDE_MS * 3);
    expect(step()).toBe("1/3");
    setVisible(true);
    tick(SLIDE_MS);
    expect(step()).toBe("2/3");
  });

  it("stops when the reader presses Pause and starts again on Play", () => {
    render(<MediaCarousel items={stills} label="Demo" />);
    const toggle = screen.getByRole("button", { name: "Pause" });
    fireEvent.click(toggle);
    // Clicking also focuses; take focus away so only the toggle is holding.
    fireEvent.blur(toggle);
    tick(SLIDE_MS * 3);
    expect(step()).toBe("1/3");
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    fireEvent.blur(screen.getByRole("button", { name: "Pause" }));
    tick(SLIDE_MS);
    expect(step()).toBe("2/3");
  });

  it("never moves by itself under reduced motion, and offers no Pause", () => {
    stubReducedMotion(true);
    render(<MediaCarousel items={stills} label="Demo" />);
    tick(SLIDE_MS * 5);
    expect(step()).toBe("1/3");
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    expect(step()).toBe("2/3");
  });

  it("jumps with the numbered buttons and marks the current one", () => {
    render(<MediaCarousel items={stills} label="Demo" />);
    fireEvent.click(screen.getByRole("button", { name: "Step 3: Result" }));
    expect(step()).toBe("3/3");
    expect(screen.getByRole("button", { name: "Step 3: Result" })).toHaveAttribute(
      "aria-current",
      "step",
    );
    expect(screen.getByRole("button", { name: "Step 1: Ask" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("steps with the arrow keys, Home and End", () => {
    render(<MediaCarousel items={stills} label="Demo" />);
    const region = screen.getByRole("region", { name: "Demo" });
    fireEvent.keyDown(region, { key: "ArrowLeft" });
    expect(step()).toBe("3/3");
    fireEvent.keyDown(region, { key: "ArrowRight" });
    expect(step()).toBe("1/3");
    fireEvent.keyDown(region, { key: "End" });
    expect(step()).toBe("3/3");
    fireEvent.keyDown(region, { key: "Home" });
    expect(step()).toBe("1/3");
  });

  it("lets a clip play to the end before moving on", () => {
    const clips = [
      { src: "/media/work/t/a.mp4", alt: "First clip of the demo", caption: "Clip A", poster: "/media/work/t/a.webp" },
      { src: "/media/work/t/b.mp4", alt: "Second clip of the demo", caption: "Clip B", poster: "/media/work/t/b.webp" },
    ];
    const { container } = render(<MediaCarousel items={clips} label="Clips" />);
    tick(SLIDE_MS * 2);
    expect(step()).toBe("1/2");
    const first = container.querySelectorAll("video")[0];
    expect(first.loop).toBe(false);
    fireEvent.ended(first);
    expect(step()).toBe("2/2");
  });
});
