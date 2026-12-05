import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import {
  AgentGraph,
  CLEAR,
  FONT,
  H,
  MUTED,
  NODES,
  NODE_TRACKING,
  RUN_END,
  W,
  labelOffset,
} from "./AgentGraph";

function stubReducedMotion(matches: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: matches && query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

// Drive rAF by hand and report the panel as on screen, so a test can step
// through a whole run in a few hundred synchronous frames.
function stubFrames() {
  let queue: FrameRequestCallback[] = [];
  let now = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    queue.push(cb);
    return queue.length;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    queue = [];
  });
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private cb: IntersectionObserverCallback) {}
      observe() {
        this.cb([{ isIntersecting: true } as IntersectionObserverEntry], this as never);
      }
      disconnect() {}
      unobserve() {}
      takeRecords() {
        return [];
      }
    },
  );
  return (seconds: number) =>
    act(() => {
      const end = now + seconds * 1000;
      while (now < end) {
        now += 40;
        const run = queue;
        queue = [];
        run.forEach((cb) => cb(now));
      }
    });
}

const satLabels = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<SVGTextElement>('[data-graph-label="sat"]'));
const shown = (el: SVGTextElement) => Number(el.style.opacity) > 0;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AgentGraph", () => {
  it("draws the finished map at once under reduced motion, with no replay button", () => {
    stubReducedMotion(true);
    const { container } = render(<AgentGraph />);
    const labels = satLabels(container);
    expect(labels).toHaveLength(18);
    // every satellite is visible; only the lit node's cluster (evals, the
    // first three) is at full strength, the rest stay muted
    labels.forEach((l, i) => {
      expect(shown(l)).toBe(true);
      if (i < 3) expect(Number(l.style.opacity)).toBeGreaterThan(0.9);
      else expect(Number(l.style.opacity)).toBeCloseTo(MUTED, 2);
    });
    expect(screen.getByText("map")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("plays once, then offers a re-run that clears the map and plays again", () => {
    stubReducedMotion(false);
    const step = stubFrames();
    const { container } = render(<AgentGraph />);
    expect(satLabels(container).filter(shown)).toHaveLength(0);
    expect(screen.getByText("running")).toBeInTheDocument();

    step(RUN_END / 2);
    const midway = satLabels(container).filter(shown).length;
    expect(midway).toBeGreaterThan(0);
    expect(midway).toBeLessThan(18);
    expect(screen.queryByRole("button")).toBeNull();

    step(RUN_END / 2 + 0.2);
    expect(satLabels(container).filter(shown)).toHaveLength(18);
    const replay = screen.getByRole("button", { name: "Replay the system graph" });

    // the finished map stays put
    step(5);
    expect(satLabels(container).filter(shown)).toHaveLength(18);

    fireEvent.click(replay);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("running")).toBeInTheDocument();
    step(CLEAR + 0.1);
    expect(satLabels(container).filter(shown)).toHaveLength(0);
    step(RUN_END + 0.2);
    expect(screen.getByRole("button", { name: "Replay the system graph" })).toBeInTheDocument();
  });

  it("keeps every satellite row at least 14 units from its node name", () => {
    NODES.forEach((n) => {
      const nameRow = n.y + n.label[1];
      n.sats.forEach((s) => {
        const row = s.y + labelOffset(s.side).dy;
        expect(Math.abs(row - nameRow), `${n.short} / ${s.label}`).toBeGreaterThanOrEqual(14);
      });
    });
  });

  it("keeps every label inside the panel and clear of every other label", () => {
    // Mono glyphs are 0.6em wide; this is a guard for future edits to the
    // layout table, the browser check measures the real boxes.
    const cw = FONT * 0.6;
    type Box = { text: string; x0: number; y0: number; x1: number; y1: number };
    const box = (text: string, x: number, y: number, anchor: string, track = 0): Box => {
      const w = text.length * (cw + track * FONT);
      const x0 = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
      return { text, x0, y0: y - 8.5, x1: x0 + w, y1: y + 3 };
    };
    const boxes: Box[] = [];
    NODES.forEach((n) => {
      boxes.push(box(n.short, n.x + n.label[0], n.y + n.label[1], n.label[2], NODE_TRACKING));
      n.sats.forEach((s) => {
        const o = labelOffset(s.side);
        boxes.push(box(s.label, s.x + o.dx, s.y + o.dy, o.anchor));
      });
    });
    expect(boxes).toHaveLength(24);
    const pad = 4;
    boxes.forEach((b) => {
      expect(b.x0, b.text).toBeGreaterThanOrEqual(pad);
      expect(b.x1, b.text).toBeLessThanOrEqual(W - pad);
      expect(b.y0, b.text).toBeGreaterThanOrEqual(pad);
      expect(b.y1, b.text).toBeLessThanOrEqual(H - pad);
    });
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const hit = a.x0 < b.x1 + 2 && b.x0 < a.x1 + 2 && a.y0 < b.y1 + 2 && b.y0 < a.y1 + 2;
        expect(hit, `${a.text} / ${b.text}`).toBe(false);
      }
    }
  });
});
