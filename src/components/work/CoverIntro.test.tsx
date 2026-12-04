import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { CoverIntro, HOLD_MS, REVEAL_MS, CLOSE_MS } from "@/components/work/CoverIntro";

const clip = {
  src: "/media/work/demo/cover.mp4",
  poster: "/media/work/demo/cover.webp",
  alt: "The agent opens a page in its own browser and answers",
  aspect: "16/9",
};
const intro = {
  title: "One agent, built five times",
  stats: [
    { value: "5", label: "agent frameworks" },
    { value: "55", label: "patient messages scored" },
    { value: "8 of 8", label: "emergencies caught, every run" },
    { value: "84.8 to 87.3%", label: "fully correct" },
  ],
};

// Every observed box reports itself as on screen straight away.
class NearIO {
  constructor(protected cb: IntersectionObserverCallback) {}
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

// The reader's motion setting, which can change while the page is open.
let reduceMotion = false;
const motionListeners = new Set<() => void>();
function stubReducedMotion(reduce: boolean) {
  reduceMotion = reduce;
  motionListeners.clear();
  vi.stubGlobal("matchMedia", (q: string) => ({
    get matches() {
      return reduceMotion && q === "(prefers-reduced-motion: reduce)";
    },
    media: q,
    addEventListener: (_: string, fn: () => void) => motionListeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => motionListeners.delete(fn),
  }));
  window.matchMedia = globalThis.matchMedia;
}
const switchMotion = (reduce: boolean) =>
  act(() => {
    reduceMotion = reduce;
    motionListeners.forEach((fn) => fn());
  });

const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const card = (c: HTMLElement) => c.querySelector("[data-phase]")!;

let play: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IntersectionObserver", NearIO);
  stubReducedMotion(false);
  // jsdom has no media playback.
  play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
});

describe("CoverIntro", () => {
  it("puts the title and each figure with its label on the card as text", () => {
    render(<CoverIntro item={clip} intro={intro} />);
    expect(screen.getByText(intro.title)).toBeInTheDocument();
    const items = within(screen.getByRole("list", { name: "Key figures" })).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual([
      "5 agent frameworks",
      "55 patient messages scored",
      "8 of 8 emergencies caught, every run",
      "84.8 to 87.3% fully correct",
    ]);
  });

  it("holds the card while on screen, then opens it and only then plays the clip", () => {
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    tick(HOLD_MS - 100);
    expect(card(container)).toHaveAttribute("data-phase", "card");
    expect(play).not.toHaveBeenCalled();

    tick(100);
    expect(card(container)).toHaveAttribute("data-phase", "opening");
    expect(play).not.toHaveBeenCalled();

    tick(REVEAL_MS);
    expect(card(container)).toHaveAttribute("data-phase", "open");
    expect(play).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Replay intro" })).toBeInTheDocument();
  });

  it("waits while the cover is off screen", () => {
    vi.stubGlobal(
      "IntersectionObserver",
      class extends NearIO {
        observe() {}
      },
    );
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    tick(HOLD_MS * 4);
    expect(card(container)).toHaveAttribute("data-phase", "card");
  });

  it("starts the hold over when the cover leaves the screen mid-hold", () => {
    let report: (visible: boolean) => void = () => {};
    vi.stubGlobal(
      "IntersectionObserver",
      class extends NearIO {
        observe(el: Element) {
          report = (visible) =>
            act(() => this.cb([{ isIntersecting: visible, target: el } as IntersectionObserverEntry], this as never));
          report(true);
        }
      },
    );
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    tick(HOLD_MS - 100);
    report(false);
    report(true);
    tick(HOLD_MS - 100);
    expect(card(container)).toHaveAttribute("data-phase", "card");
    tick(100);
    expect(card(container)).toHaveAttribute("data-phase", "opening");
  });

  it("sets four figures as two rows of two, and three in one row", () => {
    const grid = () => screen.getByRole("list", { name: "Key figures" });
    const { rerender } = render(<CoverIntro item={clip} intro={intro} />);
    expect(grid()).toHaveClass("sm:grid-cols-2");
    rerender(<CoverIntro item={clip} intro={{ stats: intro.stats.slice(0, 3) }} />);
    expect(grid()).toHaveClass("sm:grid-cols-3");
    expect(grid()).not.toHaveClass("sm:grid-cols-2");
  });

  it("keeps the card up under reduced motion, with the clip's own controls", () => {
    stubReducedMotion(true);
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    tick(HOLD_MS * 4);
    expect(card(container)).toHaveAttribute("data-phase", "card");
    expect(screen.getByText("84.8 to 87.3%")).toBeInTheDocument();
    expect(container.querySelector("video")).toHaveAttribute("controls");
    expect(play).not.toHaveBeenCalled();
  });

  it("brings the card back on Replay, pauses the clip, and opens again after the hold", () => {
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    tick(HOLD_MS);
    tick(REVEAL_MS);
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    pause.mockClear();

    fireEvent.click(screen.getByRole("button", { name: "Replay intro" }));
    // The clip wipes back down still running, so it never jumps to its
    // first frame while it can be seen.
    const media = container.querySelector<HTMLElement>(".cover-intro-media")!;
    expect(media.style.clipPath).toBe("inset(100% 0 0 0)");
    expect(media.style.transition).toContain(`${CLOSE_MS}ms`);
    expect(pause).not.toHaveBeenCalled();
    // Same button, so keyboard focus stays put.
    expect(screen.getByRole("button", { name: "Skip intro" })).toBeInTheDocument();

    tick(CLOSE_MS);
    expect(card(container)).toHaveAttribute("data-phase", "card");
    expect(pause).toHaveBeenCalled();

    tick(HOLD_MS - 100);
    expect(card(container)).toHaveAttribute("data-phase", "card");
    tick(100);
    tick(REVEAL_MS);
    expect(card(container)).toHaveAttribute("data-phase", "open");
  });

  it("goes back to the running clip when Skip is pressed while Replay closes", () => {
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    tick(HOLD_MS);
    tick(REVEAL_MS);
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    fireEvent.click(screen.getByRole("button", { name: "Replay intro" }));
    tick(CLOSE_MS - 100);
    pause.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Skip intro" }));
    expect(card(container)).toHaveAttribute("data-phase", "open");
    tick(CLOSE_MS);
    expect(card(container)).toHaveAttribute("data-phase", "open");
    expect(pause).not.toHaveBeenCalled();
  });

  it("uses the plain hold again once the Replay hold has been spent", () => {
    let report: (visible: boolean) => void = () => {};
    vi.stubGlobal(
      "IntersectionObserver",
      class extends NearIO {
        observe(el: Element) {
          // Drive the cover frame; the clip's own observer just sees it on screen.
          if (!el.classList.contains("cover-intro")) return super.observe(el);
          report = (visible) =>
            act(() => this.cb([{ isIntersecting: visible, target: el } as IntersectionObserverEntry], this as never));
        }
      },
    );
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    report(true);
    tick(HOLD_MS);
    tick(REVEAL_MS);
    fireEvent.click(screen.getByRole("button", { name: "Replay intro" }));
    tick(CLOSE_MS);
    // The close is over; leaving and coming back starts an ordinary hold.
    report(false);
    report(true);
    tick(HOLD_MS - 100);
    expect(card(container)).toHaveAttribute("data-phase", "card");
    tick(100);
    expect(card(container)).toHaveAttribute("data-phase", "opening");
  });

  it("opens straight away on Skip", () => {
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    fireEvent.click(screen.getByRole("button", { name: "Skip intro" }));
    expect(card(container)).toHaveAttribute("data-phase", "opening");
    tick(REVEAL_MS);
    expect(card(container)).toHaveAttribute("data-phase", "open");
  });

  it("skips forward, not back to the card, when Skip is pressed mid-wipe", () => {
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    tick(HOLD_MS);
    expect(card(container)).toHaveAttribute("data-phase", "opening");
    fireEvent.click(screen.getByRole("button", { name: "Skip intro" }));
    expect(card(container)).toHaveAttribute("data-phase", "open");
    expect(screen.getByRole("button", { name: "Replay intro" })).toBeInTheDocument();
  });

  it("puts the caption in the row under the frame, before the toggle", () => {
    const { container } = render(<CoverIntro item={clip} intro={intro} caption="The agent at work." />);
    const row = container.querySelector(".cover-intro-row")!;
    expect(row.previousElementSibling).toHaveClass("cover-intro");
    const [cap, toggle] = Array.from(row.children);
    expect(cap.tagName).toBe("FIGCAPTION");
    expect(cap).toHaveTextContent("The agent at work.");
    expect(toggle).toBe(screen.getByRole("button", { name: "Skip intro" }));
  });

  it("keeps the card in the frame's flow, so the frame is never shorter than it", () => {
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    expect(card(container)).not.toHaveClass("absolute");
    expect(card(container)).not.toHaveClass("inset-0");
  });

  it("uncovers the clip with its clip path alone", () => {
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    const media = container.querySelector<HTMLElement>(".cover-intro-media")!;
    expect(media.style.clipPath).toBe("inset(100% 0 0 0)");
    tick(HOLD_MS);
    expect(media.style.clipPath).toBe("inset(0 0 0 0)");
    expect(media.style.transition).toContain(`${REVEAL_MS}ms`);
    expect(card(container)).not.toHaveAttribute("style");
  });

  it("keeps the hidden clip and its Full screen button out of reach until it opens", () => {
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    const media = container.querySelector<HTMLElement>(".cover-intro-media")!;
    expect(media).toHaveAttribute("inert");
    expect(media).toHaveAttribute("aria-hidden", "true");
    tick(HOLD_MS);
    tick(REVEAL_MS);
    expect(media).not.toHaveAttribute("inert");
    expect(media).not.toHaveAttribute("aria-hidden");
    fireEvent.click(screen.getByRole("button", { name: "Replay intro" }));
    expect(media).toHaveAttribute("inert");
    expect(media).toHaveAttribute("aria-hidden", "true");
  });

  it("leaves the clip reachable under reduced motion", () => {
    stubReducedMotion(true);
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    const media = container.querySelector<HTMLElement>(".cover-intro-media")!;
    expect(media).not.toHaveAttribute("inert");
    expect(media).not.toHaveAttribute("aria-hidden");
  });

  it("ships a no-script rule that uncovers the clip and sets the card above it", () => {
    const html = renderToString(<CoverIntro item={clip} intro={intro} />);
    // The server markup clips the clip away; only the script would open it.
    expect(html).toContain("clip-path:inset(100% 0 0 0)");
    const noscript = /<noscript>(.*?)<\/noscript>/s.exec(html)?.[1] ?? "";
    expect(noscript).toMatch(/^<style>.*<\/style>$/s);
    expect(noscript).toMatch(/\.cover-intro-media\s*\{[^}]*clip-path:\s*none\s*!important/);
    expect(noscript).toMatch(/\.cover-intro-card\s*\{[^}]*position:\s*static\s*!important/);
    expect(noscript).toMatch(/\.cover-intro-toggle\s*\{[^}]*display:\s*none/);
  });

  it("settles at once when reduced motion is turned on mid-hold", () => {
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    const media = container.querySelector<HTMLElement>(".cover-intro-media")!;
    tick(HOLD_MS - 200);
    switchMotion(true);
    // No wipe: the clip is uncovered without a transition, under the still card.
    expect(media.style.clipPath).toBe("");
    expect(media.style.transition).toBe("");
    expect(media).not.toHaveAttribute("inert");
    expect(container.querySelector("video")).toHaveAttribute("controls");
    tick(HOLD_MS * 4);
    expect(card(container)).toHaveAttribute("data-phase", "card");
    expect(card(container)).not.toHaveAttribute("aria-hidden");
    expect(play).not.toHaveBeenCalled();
  });

  it("pauses a running clip and stays put when reduced motion is turned on after it opens", () => {
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    tick(HOLD_MS);
    tick(REVEAL_MS);
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    pause.mockClear();
    switchMotion(true);
    expect(pause).toHaveBeenCalled();
    expect(card(container)).toHaveAttribute("data-phase", "card");
    expect(card(container)).not.toHaveAttribute("aria-hidden");
    expect(container.querySelector("video")).toHaveAttribute("controls");
  });

  it("runs the intro again, Skip included, when reduced motion is turned off", () => {
    stubReducedMotion(true);
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    tick(HOLD_MS * 2);
    switchMotion(false);
    const media = container.querySelector<HTMLElement>(".cover-intro-media")!;
    expect(container.querySelector("video")).not.toHaveAttribute("controls");
    expect(media.style.clipPath).toBe("inset(100% 0 0 0)");
    expect(card(container)).toHaveAttribute("data-phase", "card");
    fireEvent.click(screen.getByRole("button", { name: "Skip intro" }));
    expect(card(container)).toHaveAttribute("data-phase", "opening");
    tick(REVEAL_MS);
    expect(card(container)).toHaveAttribute("data-phase", "open");
    expect(screen.getByRole("button", { name: "Replay intro" })).toBeInTheDocument();
    expect(play).toHaveBeenCalled();
  });

  it("holds afresh, then opens, when reduced motion is turned off", () => {
    stubReducedMotion(true);
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    switchMotion(false);
    tick(HOLD_MS - 100);
    expect(card(container)).toHaveAttribute("data-phase", "card");
    tick(100);
    tick(REVEAL_MS);
    expect(card(container)).toHaveAttribute("data-phase", "open");
  });

  it("does not clip the clip under reduced motion", () => {
    stubReducedMotion(true);
    const { container } = render(<CoverIntro item={clip} intro={intro} />);
    expect(container.querySelector<HTMLElement>(".cover-intro-media")!.style.clipPath).toBe("");
  });
});
