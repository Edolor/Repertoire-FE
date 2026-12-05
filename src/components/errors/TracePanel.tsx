"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/cn";

export type TraceLine = {
  /** Left column, e.g. "match route". Empty for the command line. */
  step: string;
  value: string;
  tone?: "plain" | "fail" | "ok" | "dim";
};

type TracePanelProps = {
  /** Mono label on the left of the bar, e.g. "trace.404". */
  name: string;
  /** Right side of the bar once the trace has finished. */
  result: string;
  /** The command that started the trace, shown after a `$`. */
  command: string;
  lines: TraceLine[];
  /** Plain sentence for screen readers; the typed copy is hidden from them. */
  summary: string;
  className?: string;
};

const TONE: Record<NonNullable<TraceLine["tone"]>, string> = {
  plain: "text-text/90",
  fail: "text-link",
  ok: "text-text",
  dim: "text-text/70",
};

// Typing speed and the pause between lines, in ms.
const CHAR_MS = 12;
const LINE_PAUSE_MS = 120;

/**
 * The hero's system.graph frame, holding a step by step trace that types in
 * one line at a time. Untyped text is laid out but invisible, so the panel
 * never changes height while it runs. Without JS the whole trace shows.
 */
export function TracePanel({
  name,
  result,
  command,
  lines,
  summary,
  className,
}: TracePanelProps) {
  const reduced = useReducedMotion();
  const rows = [{ step: "$", value: command, tone: "plain" as const }, ...lines];
  const lengths = rows.map((r) => r.step.length + r.value.length);
  const total = lengths.reduce((a, b) => a + b, 0);

  // Characters typed so far across all rows. Starts at 0 so the server
  // render and the first client render agree.
  const [typed, setTyped] = useState(0);
  const [run, setRun] = useState(0);
  const done = reduced || typed >= total;

  useEffect(() => {
    if (reduced) return;
    setTyped(0);
    // Long traces type a few characters a tick so the whole thing lands in
    // about two seconds whatever its length.
    const chunk = Math.max(1, Math.ceil(total / 120));
    let count = 0;
    let row = 0;
    let inRow = 0;
    let timer = 0;
    const tick = () => {
      const step = Math.min(chunk, lengths[row] - inRow);
      count += step;
      inRow += step;
      setTyped(count);
      if (count >= total) return;
      let wait = CHAR_MS;
      if (inRow >= lengths[row]) {
        row += 1;
        inRow = 0;
        wait = LINE_PAUSE_MS;
      }
      timer = window.setTimeout(tick, wait);
    };
    timer = window.setTimeout(tick, 300);
    return () => window.clearTimeout(timer);
    // lengths and total follow from the lines, which are stable per page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, run, total]);

  // How much of each row is visible, and where the caret sits: in the row
  // being typed, or at the end of the last finished one during a pause.
  let budget = done ? total : typed;
  const shown = lengths.map((len) => {
    const n = Math.max(0, Math.min(len, budget));
    budget -= len;
    return n;
  });
  let caretRow = -1;
  if (!done) {
    const next = shown.findIndex((n, i) => n < lengths[i]);
    caretRow = next > 0 && shown[next] === 0 ? next - 1 : next;
  }

  return (
    <div
      className={cn(
        "relative flex w-full min-w-0 flex-col overflow-hidden border border-divider bg-surface",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-divider px-3 py-2 font-mono text-[11px] text-text/70 [@media(pointer:coarse)]:min-h-[2.75rem] [@media(pointer:coarse)]:py-0">
        <span>{name}</span>
        {done ? (
          reduced ? (
            <span aria-hidden>{result}</span>
          ) : (
            <span className="flex items-center gap-3">
              <span aria-hidden>{result}</span>
              <button
                type="button"
                onClick={() => setRun((n) => n + 1)}
                aria-label="Replay the trace"
                className="u-host -my-1 -mr-1.5 inline-flex min-h-[24px] items-center px-1.5 text-text/70 transition-colors hover:text-link [@media(pointer:coarse)]:my-0 [@media(pointer:coarse)]:min-h-[2.75rem]"
              >
                <span aria-hidden className="link-underline">↻ re-run</span>
              </button>
            </span>
          )
        ) : (
          <span aria-hidden>running</span>
        )}
      </div>

      <p className="sr-only">{summary}</p>

      <div aria-hidden className="graph-paper flex-1 px-3 py-4 font-mono text-[12px] leading-[1.8] sm:px-4">
        <ol className="flex flex-col">
          {rows.map((r, i) => {
            const show = shown[i];
            const stepShown = r.step.slice(0, show);
            const valueShown = r.value.slice(0, Math.max(0, show - r.step.length));
            const isCmd = i === 0;
            const caret = caretRow === i ? <Caret /> : null;
            const caretInStep = r.step.length > 0 && show < r.step.length;
            return (
              <li
                key={i}
                className={cn(
                  "grid min-w-0 gap-x-3",
                  isCmd ? "mb-2 grid-cols-[auto_minmax(0,1fr)]" : "grid-cols-[7.5rem_minmax(0,1fr)] max-sm:grid-cols-[7rem_minmax(0,1fr)]",
                )}
              >
                <span className={isCmd ? "text-link" : "text-text/70"}>
                  {stepShown}
                  {caretInStep && caret}
                  <span className="[.js_&]:invisible">{r.step.slice(stepShown.length)}</span>
                </span>
                <span className={cn("min-w-0 break-words [overflow-wrap:anywhere]", TONE[r.tone ?? "plain"])}>
                  {valueShown}
                  {!caretInStep && caret}
                  <span className="[.js_&]:invisible">{r.value.slice(valueShown.length)}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

// Block caret in the accent, like the header's `aa` mark. Zero width in the
// flow so the untyped text behind it never shifts or rewraps.
function Caret() {
  return (
    <span className="relative inline-block w-0">
      <span className="absolute -bottom-[0.22em] left-px h-[1.1em] w-[0.5em] bg-accent" />
    </span>
  );
}
