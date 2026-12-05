"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/**
 * Hero centerpiece. A packet walks a hexagon of the agent-system primitives,
 * once. Each node it reaches swells and unfolds a small cluster of the work
 * done in that area; when the packet moves on, the cluster stays behind in a
 * quieter tone, so the run builds up the whole picture and then leaves it in
 * place. The header's re-run button folds the clusters back in and plays the
 * run again.
 *
 * React renders the SVG once (plus a re-render when a run finishes or is
 * restarted). The rAF loop writes attributes straight to the DOM through refs
 * and only runs while the panel is on screen, so a run scrolled away pauses
 * and picks up where it was. Under prefers-reduced-motion the finished map is
 * drawn once and nothing moves.
 */

// The viewBox matches the panel at the narrowest width it shows at (1024), so
// 11 units render at 11px there and a little larger everywhere else.
export const W = 368;
export const H = 294;
const CX = 184;
const CY = 150;
const RX = 70;
const RY = 68;
export const FONT = 11;
// Node names are small mono caps, set apart from the lowercase satellites.
export const NODE_TRACKING = 0.1;
// The node the reduced-motion map shows lit.
const STILL_LIT = 0;

export type Side = "start" | "end" | "top" | "bottom";
type Anchor = "start" | "end" | "middle";

type Sat = { x: number; y: number; side: Side; label: string };
type NodeSpec = {
  short: string;
  name: string;
  angle: number;
  // Top and bottom names sit inside the ring. Side names sit just outside
  // their node, on the far side from their cluster, so two side names never
  // share a row across the ring and read as one phrase.
  label: [dx: number, dy: number, anchor: Anchor];
  sats: Sat[];
};

// Ring order is the order the packet visits, starting at evals so the first
// cluster to open sits over the middle of the panel. Satellite dots are
// absolute positions, placed by hand so every label clears its neighbours,
// the ring and the panel edge with the whole map showing, and so no satellite
// row sits within 14 units of a node name (a name and a satellite on one row
// read as a phrase). Each cluster is listed clockwise around its node, which
// is also the order the dots open in.
const SPEC: NodeSpec[] = [
  {
    short: "evals",
    name: "evals",
    angle: 270,
    label: [0, 22, "middle"],
    sats: [
      { x: 160, y: 55, side: "end", label: "LLM judges" },
      { x: 184, y: 38, side: "top", label: "prompt-injection tests" },
      { x: 208, y: 55, side: "start", label: "bootstrap CIs" },
    ],
  },
  {
    short: "orch",
    name: "orchestration",
    angle: -30,
    label: [8, 17, "start"],
    sats: [
      { x: 237, y: 73, side: "start", label: "5 agent frameworks" },
      { x: 251, y: 92, side: "start", label: "multi-server MCP" },
      { x: 266, y: 111, side: "start", label: "LangGraph" },
    ],
  },
  {
    short: "tools",
    name: "tool execution",
    angle: 30,
    label: [8, -9, "start"],
    sats: [
      { x: 264, y: 189, side: "start", label: "approval gates" },
      { x: 257, y: 208, side: "start", label: "two-phase calls" },
      { x: 250, y: 227, side: "start", label: "deferred schemas" },
    ],
  },
  {
    short: "mcp",
    name: "MCP",
    angle: 90,
    label: [0, -13, "middle"],
    sats: [
      { x: 210, y: 246, side: "start", label: "backoff reconnect" },
      { x: 184, y: 262, side: "bottom", label: "stdio · HTTP · SSE" },
      { x: 158, y: 246, side: "end", label: "OAuth 2.1 + PKCE" },
    ],
  },
  {
    short: "runtime",
    name: "runtime",
    angle: 150,
    label: [-8, -9, "end"],
    sats: [
      { x: 146, y: 227, side: "end", label: "realtime voice agent" },
      { x: 111, y: 208, side: "end", label: "prompt caching" },
      { x: 103, y: 189, side: "end", label: "tracing" },
    ],
  },
  {
    short: "memory",
    name: "memory",
    angle: 210,
    label: [-8, 17, "end"],
    sats: [
      { x: 102, y: 111, side: "end", label: "document AI" },
      { x: 117, y: 92, side: "end", label: "hybrid search" },
      { x: 131, y: 73, side: "end", label: "grounded assistant" },
    ],
  },
];

const rad = (d: number) => (d * Math.PI) / 180;

export const NODES = SPEC.map((n) => {
  const x = CX + RX * Math.cos(rad(n.angle));
  const y = CY + RY * Math.sin(rad(n.angle));
  return {
    ...n,
    x,
    y,
    // Polar form relative to the node, so a cluster can swing open around it.
    sats: n.sats.map((s) => ({
      ...s,
      len: Math.hypot(s.x - x, s.y - y),
      ang: Math.atan2(s.y - y, s.x - x),
    })),
  };
});
const N = NODES.length;

/** Where a satellite's label sits relative to its dot. */
export function labelOffset(side: Side): { dx: number; dy: number; anchor: Anchor } {
  switch (side) {
    case "start":
      return { dx: 7, dy: 4, anchor: "start" };
    case "end":
      return { dx: -7, dy: 4, anchor: "end" };
    case "top":
      return { dx: 0, dy: -8, anchor: "middle" };
    case "bottom":
      return { dx: 0, dy: 15, anchor: "middle" };
  }
}

// Timeline in seconds. Each node gets STEP: TRAVEL of it is the packet on the
// edge, the rest is the dwell while its cluster opens.
const STEP = 2.4;
const TRAVEL = 0.7;
const EXPAND = 0.5;
const CONTRACT = 0.45;
const SAT_DELAY = 0.1;
const SAT_STAGGER = 0.07;
const SAT_OPEN = 0.6;
const RUN = N * STEP;
// The run is over once the last node has settled back and the packet is gone;
// the packet fades over the same span, so "running" never outlives it.
const SETTLE = 0.45;
export const RUN_END = RUN + SETTLE;
// Folding the clusters back in before a re-run.
export const CLEAR = 0.6;

const SWING = rad(-14); // clusters open with a small clockwise swing
const DRIFT = rad(2.2);
const DRIFT_PERIOD = 9;
// Label strength once a cluster is no longer the active one.
export const MUTED = 0.66;
// Node name ink at rest.
const NODE_INK = 0.9;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const arriveAt = (k: number) => k * STEP + TRAVEL;

function focusOf(k: number, t: number) {
  const up = easeOut(clamp01((t - arriveAt(k)) / EXPAND));
  const down = easeInOut(clamp01((t - (k + 1) * STEP) / CONTRACT));
  return up * (1 - down);
}

function unfoldOf(k: number, j: number, t: number) {
  return easeOut(clamp01((t - arriveAt(k) - SAT_DELAY - j * SAT_STAGGER) / SAT_OPEN));
}

// The edge into node k lights while the packet is on it, then lets go.
function edgeHeat(k: number, t: number) {
  const on = clamp01((t - k * STEP) / 0.15);
  const off = clamp01((t - arriveAt(k)) / 0.5);
  return easeInOut(on) * (1 - easeInOut(off));
}

const pct = (v: number) => Math.round(v * 100);
const ink = (a: number) => `rgb(var(--text) / ${a})`;
const tint = (p: number, accentAlpha: number, inkAlpha: number) =>
  p <= 0
    ? ink(inkAlpha)
    : `color-mix(in srgb, rgb(var(--accent) / ${accentAlpha}) ${p}%, ${ink(inkAlpha)})`;
const nodeFill = (p: number) =>
  p <= 0 ? "rgb(var(--bg))" : `color-mix(in srgb, rgb(var(--accent)) ${p}%, rgb(var(--bg)))`;

type SatEls = {
  g: SVGGElement | null;
  spoke: SVGLineElement | null;
  dot: SVGCircleElement | null;
  text: SVGTextElement | null;
};
type NodeEls = {
  ring: SVGCircleElement | null;
  halo: SVGCircleElement | null;
  text: SVGTextElement | null;
};
type Els = {
  edges: (SVGLineElement | null)[];
  nodes: NodeEls[];
  sats: SatEls[][];
  packet: SVGGElement | null;
};

const STYLE_KEYS = new Set(["opacity", "fill", "stroke"]);

// Skip DOM writes when a value hasn't changed since the last frame.
const written = new WeakMap<Element, Record<string, string>>();
function put(el: Element | null, key: string, value: string) {
  if (!el) return;
  let seen = written.get(el);
  if (!seen) written.set(el, (seen = {}));
  if (seen[key] === value) return;
  seen[key] = value;
  if (STYLE_KEYS.has(key)) (el as SVGElement).style.setProperty(key, value);
  else el.setAttribute(key, value);
}

const f2 = (v: number) => v.toFixed(2);

type Frame =
  | { mode: "run"; t: number; clock: number }
  | { mode: "clear"; t: number; clock: number }
  | { mode: "still" };

/**
 * Paint one moment. "run" is a point in the run, "clear" is a point in the
 * fold-back before a re-run, "still" is the finished map with nothing moving.
 * `clock` is free-running time for the drift, so the drift never jumps when a
 * run ends or restarts.
 */
function paint(els: Els, frame: Frame) {
  const still = frame.mode === "still";
  const t = still ? RUN_END : frame.t;
  const clock = still ? 0 : frame.clock;
  const running = frame.mode === "run";

  for (let k = 0; k < N; k++) {
    const node = NODES[k];
    const f = running ? focusOf(k, t) : still && k === STILL_LIT ? 1 : 0;
    const p = pct(f);
    const nel = els.nodes[k];
    put(nel.ring, "r", f2(4.5 + 2.6 * f));
    put(nel.ring, "stroke", tint(p, 1, 0.5));
    put(nel.ring, "fill", nodeFill(p));
    put(nel.halo, "r", f2(8 + 6 * f));
    put(nel.halo, "opacity", f2(0.5 * f));
    put(nel.text, "fill", tint(p, 1, NODE_INK));

    // Edges are indexed by their start node, so the edge into k is k - 1.
    const heat = running ? edgeHeat(k, t) : 0;
    put(els.edges[(k - 1 + N) % N], "stroke", tint(pct(heat), 0.9, 0.22));

    // Folding back: labels go first, then the dots pull in along their spokes.
    const fold = frame.mode === "clear" ? easeInOut(clamp01((t - k * 0.04) / 0.4)) : 0;

    node.sats.forEach((s, j) => {
      const sel = els.sats[k][j];
      const u = frame.mode === "clear" ? 1 - fold : still ? 1 : unfoldOf(k, j, t);
      if (u <= 0.001) {
        put(sel.g, "opacity", "0");
        put(sel.text, "opacity", "0");
        return;
      }
      const drift = still
        ? 0
        : DRIFT * Math.sin((2 * Math.PI * clock) / DRIFT_PERIOD + k * 0.9 + j * 1.7);
      const swing = running ? (1 - u) * SWING : 0;
      const a = s.ang + swing + drift * u;
      const len = s.len * (0.2 + 0.8 * u);
      const dx = len * Math.cos(a);
      const dy = len * Math.sin(a);
      put(sel.g, "opacity", f2(Math.min(1, u * 1.6)));
      put(sel.g, "transform", `translate(${f2(node.x + dx)} ${f2(node.y + dy)})`);
      put(sel.spoke, "x2", f2(-dx));
      put(sel.spoke, "y2", f2(-dy));
      put(sel.spoke, "stroke", tint(p, 0.75, 0.24));
      put(sel.dot, "r", f2(1.8 + 0.8 * f));
      put(sel.dot, "fill", tint(p, 1, 0.55));
      // The label rides the drift but not the swing or the spoke growth: it
      // fades in where it will rest, with a short slide out, so a label that
      // is still arriving never brushes its neighbours.
      const la = s.ang + drift * u;
      const ll = s.len * (0.96 + 0.04 * u);
      put(
        sel.text,
        "transform",
        `translate(${f2(node.x + ll * Math.cos(la))} ${f2(node.y + ll * Math.sin(la))})`,
      );
      const reveal =
        frame.mode === "clear" ? 1 - clamp01(fold * 2.5) : clamp01((u - 0.65) / 0.35);
      put(sel.text, "opacity", f2(reveal * (MUTED + (0.95 - MUTED) * f)));
    });
  }

  if (!running) {
    put(els.packet, "opacity", "0");
    return;
  }
  let px = NODES[N - 1].x;
  let py = NODES[N - 1].y;
  if (t < RUN) {
    const k = Math.floor(t / STEP);
    const from = NODES[(k - 1 + N) % N];
    const to = NODES[k];
    const q = easeInOut(clamp01((t - k * STEP) / TRAVEL));
    px = from.x + (to.x - from.x) * q;
    py = from.y + (to.y - from.y) * q;
  }
  put(els.packet, "opacity", f2(1 - clamp01((t - RUN) / SETTLE)));
  put(els.packet, "transform", `translate(${f2(px)} ${f2(py)})`);
}

const SUMMARY =
  "Agent system map. " +
  NODES.map((n) => `${n.name}: ${n.sats.map((s) => s.label).join(", ")}`).join(". ") +
  ".";

export function AgentGraph() {
  const reduced = useReducedMotion();
  const [done, setDone] = useState(false);
  const replay = useRef<() => void>(() => {});
  const svgRef = useRef<SVGSVGElement>(null);
  const els = useRef<Els>({
    edges: [],
    nodes: NODES.map(() => ({ ring: null, halo: null, text: null })),
    sats: NODES.map((n) => n.sats.map(() => ({ g: null, spoke: null, dot: null, text: null }))),
    packet: null,
  });

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (reduced) {
      paint(els.current, { mode: "still" });
      return;
    }
    let raf = 0;
    let last = 0;
    let clock = 0;
    let mode: "run" | "clear" = "run";
    let t = 0;
    let finished = false;
    let idle = 0;
    const loop = (now: number) => {
      // Cap the step so a run that was scrolled away resumes where it was.
      const delta = last ? Math.min(now - last, 50) / 1000 : 0.016;
      last = now;
      clock += delta;
      if (mode === "clear") {
        t += delta;
        if (t >= CLEAR) {
          mode = "run";
          t = 0;
        }
        paint(els.current, { mode: "clear", t, clock });
      } else if (!finished) {
        t = Math.min(t + delta, RUN_END);
        paint(els.current, { mode: "run", t, clock });
        if (t >= RUN_END) {
          finished = true;
          setDone(true);
        }
      } else {
        // Finished: only the slow drift is left, so 30fps is plenty.
        idle += delta;
        if (idle >= 0.033) {
          idle = 0;
          paint(els.current, { mode: "run", t: RUN_END, clock });
        }
      }
      raf = requestAnimationFrame(loop);
    };
    replay.current = () => {
      if (!finished) return;
      finished = false;
      mode = "clear";
      t = 0;
      setDone(false);
    };
    paint(els.current, { mode: "run", t: 0, clock: 0 });
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !raf) {
          last = 0;
          raf = requestAnimationFrame(loop);
        } else if (!e.isIntersecting && raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(svg);
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
      replay.current = () => {};
      setDone(false);
    };
  }, [reduced]);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden border border-divider bg-surface">
      <div className="flex items-center justify-between border-b border-divider px-3 py-2 font-mono text-[11px] text-text/70">
        <span>system.graph</span>
        {reduced ? (
          <span aria-hidden>map</span>
        ) : done ? (
          <button
            type="button"
            onClick={() => replay.current()}
            aria-label="Replay the system graph"
            className="u-host -my-1 -mr-1.5 inline-flex min-h-[24px] items-center px-1.5 text-text/70 transition-colors hover:text-link"
          >
            <span aria-hidden className="link-underline">↻ re-run</span>
          </button>
        ) : (
          <span aria-hidden>running</span>
        )}
      </div>
      <div className="graph-paper relative min-h-[296px] flex-1">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="absolute inset-0 h-full w-full"
          role="img"
          aria-label={SUMMARY}
        >
          {NODES.map((n, i) => {
            const q = NODES[(i + 1) % N];
            return (
              <line
                key={`e${i}`}
                ref={(el) => {
                  els.current.edges[i] = el;
                }}
                x1={n.x}
                y1={n.y}
                x2={q.x}
                y2={q.y}
                strokeWidth={1}
                strokeDasharray="2 4"
                style={{ stroke: ink(0.22) }}
              />
            );
          })}

          {NODES.map((n, k) =>
            n.sats.map((_, j) => {
              const ref = els.current.sats[k][j];
              return (
                <g
                  key={`s${k}-${j}`}
                  ref={(el) => {
                    ref.g = el;
                  }}
                  transform={`translate(${n.x} ${n.y})`}
                  style={{ opacity: 0 }}
                >
                  <line
                    ref={(el) => {
                      ref.spoke = el;
                    }}
                    x1={0}
                    y1={0}
                    x2={0}
                    y2={0}
                    strokeWidth={1}
                    style={{ stroke: ink(0.24) }}
                  />
                  <circle
                    ref={(el) => {
                      ref.dot = el;
                    }}
                    r={1.8}
                    style={{ fill: ink(0.55) }}
                  />
                </g>
              );
            }),
          )}

          {NODES.map((n, k) =>
            n.sats.map((s, j) => {
              const o = labelOffset(s.side);
              const ref = els.current.sats[k][j];
              return (
                <text
                  key={`t${k}-${j}`}
                  ref={(el) => {
                    ref.text = el;
                  }}
                  data-graph-label="sat"
                  transform={`translate(${s.x} ${s.y})`}
                  x={o.dx}
                  y={o.dy}
                  textAnchor={o.anchor}
                  className="fill-text font-mono"
                  style={{ fontSize: FONT, opacity: 0 }}
                >
                  {s.label}
                </text>
              );
            }),
          )}

          {NODES.map((n, k) => {
            const ref = els.current.nodes[k];
            const [dx, dy, anchor] = n.label;
            return (
              <g key={`n${k}`}>
                <circle
                  ref={(el) => {
                    ref.halo = el;
                  }}
                  cx={n.x}
                  cy={n.y}
                  r={8}
                  fill="none"
                  strokeWidth={1}
                  className="stroke-accent"
                  style={{ opacity: 0 }}
                />
                <circle
                  ref={(el) => {
                    ref.ring = el;
                  }}
                  cx={n.x}
                  cy={n.y}
                  r={4.5}
                  strokeWidth={1.4}
                  style={{ stroke: ink(0.5), fill: "rgb(var(--bg))" }}
                />
                <text
                  ref={(el) => {
                    ref.text = el;
                  }}
                  data-graph-label="node"
                  x={n.x + dx}
                  y={n.y + dy}
                  textAnchor={anchor}
                  className="font-mono uppercase"
                  style={{
                    fontSize: FONT,
                    letterSpacing: `${NODE_TRACKING}em`,
                    fill: ink(NODE_INK),
                  }}
                >
                  {n.short}
                </text>
              </g>
            );
          })}

          <g
            ref={(el) => {
              els.current.packet = el;
            }}
            transform={`translate(${NODES[N - 1].x} ${NODES[N - 1].y})`}
            style={{ opacity: 0 }}
          >
            <circle r={5.5} fill="none" strokeWidth={1} className="stroke-accent" opacity={0.45} />
            <circle r={2.6} className="fill-accent" />
          </g>
        </svg>
      </div>
    </div>
  );
}
