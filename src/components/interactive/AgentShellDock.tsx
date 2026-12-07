"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { RollText } from "@/components/primitives/RollText";
import { useOsMode } from "@/components/os/OsModeContext";
import { cn } from "@/lib/cn";
import { Terminal, type TerminalHandle } from "./Terminal";

export const DOCK_KEY = "agent-shell-open";

// Articles and case studies keep the reading column clear.
const HIDDEN_ON = /^\/(work|writing)\/[^/]+/;

/**
 * The agent shell as a chat-style widget docked to the bottom-right corner.
 * The terminal mounts on first open (so the boot typing plays where someone
 * can see it) and then stays mounted: minimizing keeps the transcript,
 * closing starts a fresh session next time.
 */
export function AgentShellDock() {
  const pathname = usePathname();
  const { active: osMode } = useOsMode();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  // Bumped by "close" to remount the terminal with a clean transcript.
  const [session, setSession] = useState(0);
  const [started, setStarted] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<TerminalHandle>(null);
  // Only a click or key on the launcher moves focus; a panel restored from
  // the session on page load leaves focus where it is.
  const focusOnOpen = useRef(false);
  const visible = mounted && !osMode && !HIDDEN_ON.test(pathname ?? "");
  const home = pathname === "/";

  useEffect(() => {
    setMounted(true);
    if (sessionStorage.getItem(DOCK_KEY) === "1") {
      setStarted(true);
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    if (mounted) sessionStorage.setItem(DOCK_KEY, open ? "1" : "0");
  }, [open, mounted]);

  // Flags on <html> for the back-to-top button: stack above the launcher
  // while it is on the page, step aside while the panel is open.
  useEffect(() => {
    if (!visible) return;
    const root = document.documentElement;
    root.dataset.shellDock = "";
    if (open) root.dataset.shellOpen = "";
    return () => {
      delete root.dataset.shellDock;
      delete root.dataset.shellOpen;
    };
  }, [visible, open]);

  const hide = useCallback((reset: boolean) => {
    const panel = panelRef.current;
    const hadFocus =
      !!panel && (panel.contains(document.activeElement) || document.activeElement === document.body);
    setOpen(false);
    if (reset) setSession((s) => s + 1);
    if (hadFocus) launcherRef.current?.focus();
  }, []);

  const show = () => {
    focusOnOpen.current = true;
    setStarted(true);
    setOpen(true);
  };

  // React 18 has no `inert` prop; set it by hand so a hidden panel is out
  // of the tab order and the accessibility tree.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (open) panel.removeAttribute("inert");
    else panel.setAttribute("inert", "");
  });

  // Focus the prompt once the panel is showing. The input is disabled while
  // the boot line types itself, so fall back to the panel.
  useEffect(() => {
    if (!open || !focusOnOpen.current) return;
    focusOnOpen.current = false;
    const id = requestAnimationFrame(() => {
      termRef.current?.focus();
      const panel = panelRef.current;
      if (panel && !panel.contains(document.activeElement)) panel.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const t = e.target as Node | null;
      const inWidget =
        !!t && (panelRef.current?.contains(t) || launcherRef.current?.contains(t));
      if (!inWidget && t !== document.body) return;
      hide(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, hide]);

  if (!visible) return null;

  const ctl =
    "grid h-11 w-11 place-items-center rounded-[2px] text-text/70 transition-colors duration-150 hover:bg-bg hover:text-text sm:h-9 sm:w-9";

  // Portaled to <body>: the page transition leaves a transform on the
  // content wrapper, which would pin a fixed child to the page instead.
  return createPortal(
    <div className="agent-dock">
      <div
        ref={panelRef}
        id="agent-shell-panel"
        role="dialog"
        aria-label="Agent shell"
        aria-hidden={open ? undefined : true}
        tabIndex={-1}
        data-lenis-prevent
        data-shell-panel
        className={cn(
          // Phones: a full-height sheet. Larger screens: a bordered panel
          // stacked 12px above the launcher. No shadows; the border carries it.
          "fixed inset-0 z-[60] flex h-[100dvh] flex-col overflow-hidden bg-surface pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] outline-none sm:pb-0 sm:pt-0",
          "sm:inset-auto sm:bottom-[calc(max(1.25rem,env(safe-area-inset-bottom))+3.5rem)] sm:right-6 sm:h-[420px] sm:max-h-[calc(100dvh-104px)] sm:w-[360px] sm:rounded-[4px] sm:border sm:border-text/20",
          "origin-bottom-right transition-[opacity,transform,visibility] duration-200 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none",
          open
            ? "visible translate-y-0 scale-100 opacity-100"
            : "invisible pointer-events-none translate-y-2 scale-[.98] opacity-0",
        )}
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-divider py-0.5 pl-4 pr-1 font-mono">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
          <p className="text-xs text-text/70">agent shell</p>
          <div className="ml-auto flex items-center">
            <button
              type="button"
              onClick={() => hide(false)}
              aria-label="Minimize agent shell"
              title="Minimize"
              className={ctl}
            >
              <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M4 8h8" strokeLinecap="round" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => hide(true)}
              aria-label="Close agent shell"
              title="Close and clear"
              className={ctl}
            >
              <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
        {started && (
          <Terminal key={session} ref={termRef} fill className="min-h-0 flex-1" />
        )}
      </div>

      <Button
        ref={launcherRef}
        type="button"
        variant="secondary"
        onClick={() => (open ? hide(false) : show())}
        aria-expanded={open}
        aria-controls="agent-shell-panel"
        aria-label={open ? "Hide agent shell" : "Open agent shell"}
        data-shell-launcher
        // Umami reads this on click, before the state flips, so only an
        // opening click is counted, not hiding the panel again.
        data-umami-event={open ? undefined : "chat-open"}
        className={cn(
          "fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-50 h-11 w-11 border-text/20 bg-bg px-0 sm:right-6 min-[1480px]:w-auto min-[1480px]:px-4",
          // The worded pill only fits beside the content column from 1480px;
          // narrower, it is the same 44px square as back-to-top. Phones keep
          // one floating control at most: the shell is a home page thing there.
          !home && "max-sm:hidden",
        )}
      >
        <span aria-hidden className="text-accent">
          {open ? "×" : ">_"}
        </span>
        <RollText className="hidden min-[1480px]:inline-flex">agent shell</RollText>
      </Button>
    </div>,
    document.body,
  );
}
