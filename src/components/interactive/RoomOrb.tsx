"use client";

import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { ROOM_URL } from "@/content/site";
import { useOsMode } from "@/components/os/OsModeContext";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/cn";
import type { OrbPointer } from "./RoomOrbScene";

// Wide screens with a mouse or trackpad only. Below this the left gutter is
// too thin for the orb, and touch devices never fetch the 3D code at all.
export const ORB_QUERY = "(min-width: 1280px) and (pointer: fine)";

const POSTER = "/media/work/reading-room-3d/cover-poster.webp";

// Orb diameter: 112px at 1280, 176px at 1440, capped at 210px. 42% of it
// sits past the left edge, so the visible cap (58%, or 62% while hovered at
// 1.08x) stays inside the gutter beside the 72rem content column, and the
// ring label keeps 24px clear of the column.
const SIZE = "clamp(112px, calc(40vw - 400px), 210px)";
const HIDDEN = 0.42;
// Canvas edge over diameter: a thin spare ring for the bob.
const PAD = 1.12;

// The dive: the orb swells from its spot until the glass fills the window,
// then the browser goes to the room. Reduced motion gets a short fade.
export const DIVE_MS = 850;
export const FADE_MS = 200;
const DIVE_EASE = "cubic-bezier(.4,0,.2,1)";

// Indirection so tests can watch the navigation without a real page load.
export const leavePage = { to: (url: string) => window.location.assign(url) };

const RoomOrbScene = dynamic(() => import("./RoomOrbScene"), { ssr: false });

// The orb is decoration. If WebGL or its chunk fails, it disappears and
// the page carries on.
class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// Warm up the connection to the room while the cursor or focus is on the
// orb, so the jump at the end of the dive is quick. Preconnect only: the
// site's CSP (default-src 'self') blocks a cross-origin rel=prefetch.
function warmUp(url: string) {
  if (document.querySelector("link[data-room-warm]")) return;
  const l = document.createElement("link");
  l.rel = "preconnect";
  l.href = new URL(url, location.href).origin;
  l.dataset.roomWarm = "";
  document.head.appendChild(l);
}

const LABEL = "Step inside the 3D room \u2192";
// Where the label sits on the ring: centred a little above three o'clock,
// on the visible side, so it reads over the shoulder of the sphere.
const LABEL_AT = -26;
// 11px mono at 0.12em tracking: about 7.9px a character.
const LABEL_PX = LABEL.length * 11 * 0.72;

function useDiameter(ref: RefObject<HTMLElement>, on: boolean) {
  const [d, setD] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    const ro = new ResizeObserver(() => setD(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, on]);
  return d;
}

/**
 * The label, set on a ring just outside the glass so it hugs the sphere.
 * SVG text stays crisp at 11px where text drawn in WebGL would not. It
 * drifts a few degrees with the float, shows softly at rest and, on hover
 * or focus, slides along the ring into place at full strength. Decorative:
 * the link carries the accessible name.
 */
function Ring({ d, still, hidden }: { d: number; still: boolean; hidden: boolean }) {
  const r = d / 2 + 9;
  // On a small orb the label takes more of the ring; slide its centre down
  // so its first letter never starts past about eleven o'clock, where the
  // ring runs off the left edge of the window.
  const half = (LABEL_PX / 2 / r) * (180 / Math.PI);
  const at = Math.max(LABEL_AT, -78 + half);
  const a = ((at - 180) * Math.PI) / 180;
  const x = r * Math.cos(a);
  const y = r * Math.sin(a);
  // A full clockwise circle starting opposite the label, so 50% lands on it.
  const path = `M ${x} ${y} A ${r} ${r} 0 1 1 ${-x} ${-y} A ${r} ${r} 0 1 1 ${x} ${y}`;
  return (
    // Below 1360 the label's arc would come within 24px of the content
    // column even on the smaller orb, so there the orb goes without it.
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 hidden h-full w-full overflow-visible min-[1360px]:block"
      viewBox={`${-d / 2} ${-d / 2} ${d} ${d}`}
    >
      <defs>
        <path id="room-orb-ring" d={path} />
      </defs>
      <g>
        {!still && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            values="-3;3;-3"
            dur="9s"
            calcMode="spline"
            keySplines=".4 0 .6 1;.4 0 .6 1"
            repeatCount="indefinite"
          />
        )}
        <g
          className={cn(
            "text-link transition-[opacity,transform] duration-300 ease-[cubic-bezier(.4,0,.2,1)] [transform-origin:0_0] motion-reduce:transition-none",
            still ? "" : "-rotate-[22deg]",
            hidden
              ? "opacity-0"
              : "opacity-[0.55] group-hover:rotate-0 group-hover:opacity-100 group-focus-visible:rotate-0 group-focus-visible:opacity-100",
          )}
        >
          <text
            className="fill-current font-mono uppercase"
            style={{
              fontSize: 11,
              letterSpacing: "0.12em",
              stroke: "rgb(var(--bg))",
              strokeWidth: 3,
              strokeLinejoin: "round",
              paintOrder: "stroke",
            }}
          >
            <textPath href="#room-orb-ring" startOffset="50%" textAnchor="middle">
              {LABEL}
            </textPath>
          </text>
        </g>
      </g>
    </svg>
  );
}

function useMatches(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const sync = () => setMatches(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [query]);
  return matches;
}

// Fetch the 3D bundle once the page has loaded and gone idle, or on the
// first sign of a person (pointer, key, scroll), whichever comes first.
function useWhenIdle(enabled: boolean) {
  const [go, setGo] = useState(false);
  useEffect(() => {
    if (!enabled || go) return;
    let idle = 0;
    let timer = 0;
    const start = () => setGo(true);
    const schedule = () => {
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(start, { timeout: 3000 });
      else timer = window.setTimeout(start, 1200);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    const events = ["pointerdown", "keydown", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }));
    return () => {
      window.removeEventListener("load", schedule);
      events.forEach((e) => window.removeEventListener(e, start));
      if (idle) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, [enabled, go]);
  return go;
}

function useDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setDark(root.classList.contains("dark"));
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return dark;
}

/**
 * A glass orb rising from the left edge, like the ones in the 3D reading
 * room, linking to the room. Fixed to the viewport, so it is portaled to
 * <body>: the page transition leaves a transform on the content wrapper,
 * which would pin a fixed child to the page instead.
 */
export function RoomOrb() {
  const { active: osMode } = useOsMode();
  const fits = useMatches(ORB_QUERY);
  const reduced = useReducedMotion();
  const dark = useDark();
  const show = fits && !osMode;
  const load = useWhenIdle(show);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  // Scale the orb ends at when diving, or 0 when it is not.
  const [dive, setDive] = useState(0);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const pointer = useRef<OrbPointer>({ x: 0, y: 0, near: false });
  const leave = useRef(0);
  const d = useDiameter(linkRef, show);

  useEffect(() => {
    if (!show) setReady(false);
  }, [show]);

  // Back from the room restores this page from the bfcache mid-dive; put
  // the orb back where it was, without animating the way back.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      window.clearTimeout(leave.current);
      setDive(0);
    };
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("pageshow", onShow);
      window.clearTimeout(leave.current);
    };
  }, []);

  // The orb leans toward a cursor that comes within about two diameters.
  useEffect(() => {
    if (!show || reduced) return;
    const onMove = (e: PointerEvent) => {
      const el = linkRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const reach = r.width * 2;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const near = Math.hypot(dx, dy) < reach;
      pointer.current = {
        near,
        x: Math.max(-1, Math.min(1, dx / reach)),
        y: Math.max(-1, Math.min(1, dy / reach)),
      };
    };
    const onLeave = () => (pointer.current = { x: 0, y: 0, near: false });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [show, reduced]);

  const enter = () => {
    if (dive) return;
    const el = linkRef.current;
    let scale = 1;
    if (el && !reduced) {
      // Grow from where it sits until the circle reaches the far corner.
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const far = Math.max(
        ...[0, innerWidth].flatMap((x) => [0, innerHeight].map((y) => Math.hypot(x - cx, y - cy))),
      );
      scale = ((2 * far) / r.width) * 1.04;
    }
    setDive(scale);
    leave.current = window.setTimeout(() => leavePage.to(ROOM_URL), reduced ? FADE_MS : DIVE_MS);
  };

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // Cmd, Ctrl, Shift or Alt clicks keep the browser's own behaviour
    // (new tab, new window, download) with no dive.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    enter();
  };

  // Links answer Enter on their own (as a click); Space is added here.
  const onKeyDown = (e: KeyboardEvent<HTMLAnchorElement>) => {
    if (e.key !== " ") return;
    e.preventDefault();
    enter();
  };

  if (!show) return null;

  const diving = dive > 0;
  const style = {
    "--orb": SIZE,
    width: "var(--orb)",
    height: "var(--orb)",
    left: `calc(var(--orb) * -${HIDDEN})`,
  } as CSSProperties;
  // Inline so it beats the hover scale while the dive runs.
  const swell: CSSProperties | undefined =
    diving && !reduced
      ? { transform: `scale(${dive})`, transition: `transform ${DIVE_MS}ms ${DIVE_EASE}` }
      : undefined;

  return createPortal(
    <>
      {/* Dims the page behind the orb as it dives; under reduced motion it
          is the whole transition. */}
      <div
        aria-hidden
        data-room-veil
        className="pointer-events-none fixed inset-0 z-[89] bg-bg"
        style={{
          opacity: diving ? (reduced ? 1 : 0.55) : 0,
          transition: diving ? `opacity ${reduced ? FADE_MS : DIVE_MS}ms ${DIVE_EASE}` : "none",
        }}
      />
      <a
        ref={linkRef}
        href={ROOM_URL}
        aria-label="Enter my 3D reading room"
        onClick={onClick}
        onKeyDown={onKeyDown}
        onPointerEnter={() => warmUp(ROOM_URL)}
        onFocus={() => warmUp(ROOM_URL)}
        data-room-orb
        data-diving={diving ? "" : undefined}
        // Below the header (z-40), the palette and lightbox, and the skip
        // link; above everything but the skip link while it dives. The focus
        // ring clears the orb at its 1.08x focus size, inside the label.
        className={cn(
          "group fixed top-[56%] block -translate-y-1/2 rounded-full focus-visible:[outline-offset:calc(var(--orb)*0.04+3px)]",
          diving ? "z-[90]" : "z-20",
        )}
        style={style}
      >
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 block transition-[transform,opacity] duration-300 ease-[cubic-bezier(.4,0,.2,1)] group-hover:scale-[1.08] group-focus-visible:scale-[1.08] motion-reduce:transition-none",
            ready ? "opacity-100" : "opacity-0",
          )}
          style={swell}
        >
          <span className="absolute block" style={{ inset: `${(-(PAD - 1) / 2) * 100}%` }}>
            {load && (
              <Quiet>
                <RoomOrbScene
                  poster={POSTER}
                  pad={PAD}
                  still={reduced}
                  dark={dark}
                  diving={diving && !reduced}
                  pointer={pointer}
                  onReady={onReady}
                />
              </Quiet>
            )}
          </span>
          {d > 0 && <Ring d={d} still={reduced} hidden={diving} />}
        </span>
      </a>
    </>,
    document.body,
  );
}
