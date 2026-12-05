"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const ASSISTANTS = [
  { name: "Claude", base: "https://claude.ai/new?q=" },
  { name: "ChatGPT", base: "https://chatgpt.com/?q=" },
  { name: "Perplexity", base: "https://www.perplexity.ai/search?q=" },
];

const QUESTIONS = [
  "What has Aghoghomena Akasukpe built with AI agents? Use aghoghomena.com",
  "How does Aghoghomena Akasukpe evaluate LLM systems? Use aghoghomena.com",
  "Summarise Aghoghomena Akasukpe's experience from aghoghomena.com",
];

/**
 * "Ask an AI about my work": one button per assistant, each opening a small
 * menu of prefilled questions. Hover or keyboard focus opens it on desktop,
 * a tap toggles it on touch.
 */
export function AskAi() {
  return (
    <div className="grid items-center gap-3 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
      <p className="t-label text-bg/70 dark:text-text/70">Ask an AI about my work</p>
      <div className="flex flex-wrap gap-2">
        {ASSISTANTS.map((a, i) => (
          <Assistant
            key={a.name}
            {...a}
            alignEnd={i === ASSISTANTS.length - 1}
          />
        ))}
      </div>
    </div>
  );
}

function focusVisible(el: EventTarget) {
  try {
    return el instanceof Element && el.matches(":focus-visible");
  } catch {
    return false;
  }
}

function Assistant({
  name,
  base,
  alignEnd,
}: {
  name: string;
  base: string;
  /** Anchor the menu to the button's right edge so it stays on screen. */
  alignEnd?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const pointer = useRef("");
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={wrap}
      className="relative"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
      onFocus={(e) => {
        if (focusVisible(e.target)) setOpen(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onPointerDown={(e) => (pointer.current = e.pointerType)}
        onClick={() => {
          // Hover already opened it for a mouse; a click should not shut it.
          if (pointer.current === "mouse") setOpen(true);
          else setOpen((v) => !v);
          pointer.current = "";
        }}
        className="inline-flex h-9 items-center gap-2 rounded-[2px] border border-bg/25 px-3 font-mono text-[12px] font-medium uppercase tracking-[0.08em] transition-colors duration-150 hover:border-bg/70 dark:border-text/25 dark:hover:border-text/70 max-sm:min-h-[2.75rem]"
      >
        {name}
        <span aria-hidden className="text-[11px] tracking-[0.12em]">
          ↗
        </span>
      </button>
      <div
        id={id}
        className={cn(
          "absolute bottom-full z-20 w-[min(20rem,80vw)] pb-2",
          alignEnd ? "right-0" : "left-0",
          open ? "visible opacity-100" : "invisible opacity-0",
          "transition-[opacity,visibility] duration-200 motion-reduce:transition-none",
        )}
      >
        <ul className="rounded-[4px] border border-divider bg-bg p-1.5 text-text [--focus:var(--link)]">
          {QUESTIONS.map((q) => (
            <li key={q}>
              <a
                href={`${base}${encodeURIComponent(q)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="block rounded-[2px] px-3 py-2 text-sm leading-snug text-text/80 hover:bg-surface hover:text-text focus-visible:bg-surface"
              >
                {q}
                <span className="sr-only">
                  {" "}
                  (asks {name}, opens in a new tab)
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
