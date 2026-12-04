import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { InlineMedia, BLEED } from "@/components/work/InlineMedia";
import { SLIDE_MS } from "@/components/work/MediaCarousel";

const clip = {
  src: "/media/work/t/clip.mp4",
  alt: "The agent answering a question",
  poster: "/media/work/t/clip.webp",
};
const clips = [
  { ...clip, caption: "Ask" },
  { src: "/media/work/t/two.mp4", alt: "Second clip", caption: "Answer" },
];
const still = { src: "/media/work/t/still.webp", alt: "A still screen" };

class VisibleIO {
  constructor(private cb: IntersectionObserverCallback) {}
  observe(el: Element) {
    this.cb(
      [{ isIntersecting: true, target: el } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

function stubWidth(narrow: boolean) {
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: narrow && q === "(max-width: 639.98px)",
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  window.matchMedia = globalThis.matchMedia;
}

const video = () => document.querySelector("video") as HTMLVideoElement;

let requestFullscreen: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", VisibleIO);
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  requestFullscreen = vi.fn().mockResolvedValue(undefined);
  // jsdom has no Fullscreen API.
  Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
    configurable: true,
    value: requestFullscreen,
  });
});
afterEach(() => {
  delete (HTMLElement.prototype as Partial<HTMLElement>).requestFullscreen;
  Object.defineProperty(document, "fullscreenElement", {
    configurable: true,
    value: null,
  });
});

describe("InlineMedia layout", () => {
  it("runs edge to edge on phones and breaks out wide on large screens", () => {
    // The article has 20px gutters below md, so -mx-5 is a full bleed there;
    // fig-wide is the article grid's 896px breakout from 1280px.
    expect(BLEED.split(" ")).toEqual(expect.arrayContaining(["max-md:-mx-5", "fig-wide"]));
    const { container } = render(
      <InlineMedia media={{ items: [clip], caption: "One clip" }} />,
    );
    const figure = container.querySelector("figure")!;
    expect(figure.className).toBe(BLEED);
    // No side borders against the screen edge on phones; full frame from md.
    const frame = video().closest("div.overflow-hidden")!;
    expect(frame.className).toMatch(/\bborder-y\b/);
    expect(frame.className).toMatch(/\bmd:border\b/);
    // The caption keeps its inset so text never touches the edge.
    expect(screen.getByText("One clip").className).toMatch(/(^| )max-md:px-5( |$)/);
  });

  it("insets the carousel caption and controls on phones", () => {
    render(<InlineMedia media={{ items: clips, caption: "Two clips" }} />);
    const controls = screen.getByRole("button", { name: "Next step" })
      .parentElement!.parentElement!;
    expect(controls.className).toMatch(/(^| )max-md:px-5( |$)/);
  });
});

describe("InlineMedia full screen", () => {
  it("opens a clip full screen when tapped on a phone", () => {
    stubWidth(true);
    render(<InlineMedia media={{ items: [clip] }} />);
    fireEvent.click(video());
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
  });

  it("leaves clicks alone on wider screens", () => {
    stubWidth(false);
    render(<InlineMedia media={{ items: [clip] }} />);
    fireEvent.click(video());
    expect(requestFullscreen).not.toHaveBeenCalled();
  });

  it("offers a labelled Full screen button that is hidden from sm up", () => {
    stubWidth(true);
    render(<InlineMedia media={{ items: [clip] }} />);
    const button = screen.getByRole("button", {
      name: "Full screen: The agent answering a question",
    });
    expect(button.className).toMatch(/\bsm:hidden\b/);
    fireEvent.click(button);
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
  });

  it("falls back to the iPhone video player when there is no element fullscreen", () => {
    stubWidth(true);
    delete (HTMLElement.prototype as Partial<HTMLElement>).requestFullscreen;
    render(<InlineMedia media={{ items: [clip] }} />);
    const enter = vi.fn();
    Object.assign(video(), { webkitEnterFullscreen: enter });
    fireEvent.click(video());
    expect(enter).toHaveBeenCalledTimes(1);
  });

  it("shows controls and loops while full screen, then restores", () => {
    stubWidth(true);
    render(<InlineMedia media={{ items: clips }} />);
    const v = video();
    expect(v.loop).toBe(false);
    act(() => {
      v.dispatchEvent(new Event("webkitbeginfullscreen"));
    });
    expect(v.controls).toBe(true);
    expect(v.loop).toBe(true);
    act(() => {
      v.dispatchEvent(new Event("webkitendfullscreen"));
    });
    expect(v.controls).toBe(false);
    expect(v.loop).toBe(false);
  });

  it("holds the carousel on its slide while a clip is full screen", () => {
    vi.useFakeTimers();
    try {
      stubWidth(true);
      const items = [still, { ...still, src: "/media/work/t/b.webp" }];
      // Stills advance on a timer; a clip slide decides whether it holds.
      render(<InlineMedia media={{ items: [clips[0], ...items] }} />);
      const v = video();
      Object.defineProperty(document, "fullscreenElement", {
        configurable: true,
        value: v,
      });
      act(() => {
        v.dispatchEvent(new Event("fullscreenchange"));
      });
      v.dispatchEvent(new Event("ended"));
      act(() => vi.advanceTimersByTime(SLIDE_MS * 20));
      expect(screen.getByText(/^\d+\/\d+$/).textContent).toBe("1/3");

      Object.defineProperty(document, "fullscreenElement", {
        configurable: true,
        value: null,
      });
      act(() => {
        v.dispatchEvent(new Event("fullscreenchange"));
      });
      act(() => {
        v.dispatchEvent(new Event("ended"));
      });
      expect(screen.getByText(/^\d+\/\d+$/).textContent).toBe("2/3");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("InlineMedia under reduced motion", () => {
  function stubMotion(reduce: boolean) {
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: reduce && q === "(prefers-reduced-motion: reduce)",
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    window.matchMedia = globalThis.matchMedia;
  }

  it("never starts a clip but gives the reader controls to start it", () => {
    stubMotion(true);
    render(<InlineMedia media={{ items: [clip] }} />);
    expect(video().controls).toBe(true);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  });

  it("plays on its own without controls when motion is fine", () => {
    stubMotion(false);
    render(<InlineMedia media={{ items: [clip] }} />);
    expect(video().controls).toBe(false);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });
});
