"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircleQuestionMark, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { RollText } from "@/components/primitives/RollText";
import { useOsMode } from "@/components/os/OsModeContext";
import { cn } from "@/lib/cn";
import { isNarrowScreen } from "@/lib/media";
import { contactTag } from "@/lib/track";
import {
  MAX_MESSAGE,
  cleanSources,
  describeNotice,
  retryMinutes,
  streamAssistant,
  type Source,
} from "@/lib/assistant/client";
import { AssistantAnswer, plainAnswer } from "./AssistantAnswer";

export const OPEN_KEY = "assistant-open";
export const CONVERSATION_KEY = "assistant-conversation";
export const TRANSCRIPT_KEY = "assistant-transcript";
export const VISITOR_KEY = "assistant-visitor";

const CONTACT_HREF = "/#contact";
// The counter shows up once a message gets this close to the limit.
const COUNT_FROM = MAX_MESSAGE - 200;
const DETAIL_PAGE = /^\/(work|writing)\/[^/]+/;

const SUGGESTIONS = [
  "What has Mena built with AI agents?",
  "How does Mena evaluate LLM systems?",
  "What is Mena's experience?",
  "How can I get in touch?",
];
const SUMMARISE = "Summarise this page";

const LOOKING = "Looking through Mena's work…";

type Status =
  | "pending"
  | "streaming"
  | "done"
  | "refused"
  | "stopped"
  | "error"
  | "offline"
  | "rate_limited";

type Turn = {
  id: string;
  question: string;
  answer: string;
  status: Status;
  sources: Source[];
  notice?: string;
  refusal?: string;
  minutes?: number;
};

const found = (n: number) => `Found ${n} ${n === 1 ? "page" : "pages"}`;

function randomId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
}

function visitorId() {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = randomId();
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return randomId();
  }
}

function readSession(key: string) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSession(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // Storage can be off (private modes, blocked cookies). The chat still
    // works, it just forgets on reload.
  }
}

function loadTranscript(): Turn[] {
  try {
    const raw = JSON.parse(readSession(TRANSCRIPT_KEY) ?? "[]");
    // An open tab can hold turns saved by an older version of this page.
    return Array.isArray(raw) ? raw.filter((t) => t?.id && Array.isArray(t.sources)) : [];
  } catch {
    return [];
  }
}

// Retrieval is by text, so "summarise this page" has to name the page. The
// article title is the page's h1; the document title is the fallback.
function pageTitle(pathname: string) {
  const h1 = document.querySelector("#main h1, main h1")?.textContent?.trim();
  if (h1) return h1;
  const title = document.title.split(" | ")[0]?.trim();
  if (title) return title;
  return pathname.split("/").pop()?.replace(/-/g, " ") ?? "";
}

/**
 * A support-style chat docked to the bottom-right corner. Questions go to the
 * site's assistant endpoint and the reply streams in, with links to the pages
 * it drew on. The conversation lives in the session; the panel stays mounted
 * across page changes so an answer keeps streaming while someone browses.
 * Error pages pass `canSummarise={false}`: there is no article to sum up.
 */
export function AssistantDock({ canSummarise = true }: { canSummarise?: boolean }) {
  const pathname = usePathname() ?? "";
  const { active: osMode } = useOsMode();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const stopRef = useRef<HTMLButtonElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const controller = useRef<AbortController | null>(null);
  // Only a click or key on the launcher moves focus; a panel restored from
  // the session on page load leaves focus where it is.
  const focusOnOpen = useRef(false);
  const visible = mounted && !osMode;

  useEffect(() => {
    setMounted(true);
    setTurns(loadTranscript());
    if (readSession(OPEN_KEY) === "1") setOpen(true);
    return () => controller.current?.abort();
  }, []);

  useEffect(() => {
    if (mounted) writeSession(OPEN_KEY, open ? "1" : "0");
  }, [open, mounted]);

  // Settled turns survive a reload. The server remembers only the turns it
  // finished, so a stopped or failed one is on screen but not in its history.
  useEffect(() => {
    if (!mounted) return;
    const settled = turns.filter((t) => t.status !== "pending" && t.status !== "streaming");
    writeSession(TRANSCRIPT_KEY, settled.length ? JSON.stringify(settled) : null);
  }, [turns, mounted]);

  // Flags on <html> for the back-to-top button: stack above the launcher
  // while it is on the page, step aside while the panel is open.
  useEffect(() => {
    if (!visible) return;
    const root = document.documentElement;
    root.dataset.assistantDock = "";
    if (open) root.dataset.assistantOpen = "";
    return () => {
      delete root.dataset.assistantDock;
      delete root.dataset.assistantOpen;
    };
  }, [visible, open]);

  const hide = useCallback((returnFocus = true) => {
    const panel = panelRef.current;
    const hadFocus =
      !!panel && (panel.contains(document.activeElement) || document.activeElement === document.body);
    setOpen(false);
    if (returnFocus && hadFocus) launcherRef.current?.focus();
  }, []);

  const show = () => {
    focusOnOpen.current = true;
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

  useEffect(() => {
    if (!open || !focusOnOpen.current) return;
    focusOnOpen.current = false;
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      // The résumé viewer or an enlarged picture is on top: that one closes.
      if (document.querySelector('[aria-modal="true"]:not([aria-hidden="true"])')) return;
      const t = e.target as Node | null;
      const inWidget =
        !!t && (panelRef.current?.contains(t) || launcherRef.current?.contains(t));
      if (!inWidget && t !== document.body) return;
      hide();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, hide]);

  // Keep the newest text in view while it streams, unless the reader has
  // scrolled up to look at something earlier.
  const pinned = useRef(true);
  useEffect(() => {
    const log = logRef.current;
    if (log && pinned.current) log.scrollTop = log.scrollHeight;
  }, [turns]);

  const focusLog = () => logRef.current?.focus({ preventScroll: true });

  const send = useCallback(async (text: string, replaces?: string) => {
    const message = text.trim().slice(0, MAX_MESSAGE);
    if (!message || controller.current) return;

    const id = randomId();
    const patch = (next: Partial<Turn>) =>
      setTurns((all) => all.map((t) => (t.id === id ? { ...t, ...next } : t)));
    setTurns((all) => [
      ...all.filter((t) => t.id !== replaces),
      { id, question: message, answer: "", status: "pending", sources: [] },
    ]);
    pinned.current = true;
    setAnnouncement(LOOKING);
    // The suggestion or button that sent this is about to go away or be
    // disabled, which would drop keyboard focus out of the panel.
    if (document.activeElement !== inputRef.current) focusLog();

    const ctrl = new AbortController();
    controller.current = ctrl;
    setBusy(true);

    let answer = "";
    let note: string | undefined;
    // Written from inside the frame callback, so keep TS from narrowing it.
    let ended = null as "done" | "refused" | "error" | null;
    try {
      const result = await streamAssistant({
        message,
        conversationId: readSession(CONVERSATION_KEY),
        visitorId: visitorId(),
        signal: ctrl.signal,
        onFrame: (frame) => {
          if (ended) return;
          if (typeof frame.conversationId === "string") {
            writeSession(CONVERSATION_KEY, frame.conversationId);
          }
          if (typeof frame.notice === "string") {
            note = describeNotice(frame.notice) || undefined;
            if (note) {
              patch({ notice: note });
              setAnnouncement(note);
            }
          }
          if ("sources" in frame) {
            const sources = cleanSources(frame.sources);
            patch({ sources });
            if (sources.length) setAnnouncement([note, found(sources.length)].filter(Boolean).join(" "));
          }
          if (typeof frame.text === "string") {
            answer += frame.text;
            patch({ answer, status: "streaming" });
          }
          if (typeof frame.refusal === "string") {
            ended = "refused";
            // A refusal replaces the answer, even one already on screen.
            patch({ status: "refused", refusal: frame.refusal, answer: "", sources: [] });
            setAnnouncement(frame.refusal);
          } else if ("error" in frame) {
            ended = "error";
          } else if (frame.done === true && !answer.trim()) {
            // The model said nothing (a safety stop, for example).
            ended = "error";
          } else if (frame.done === true) {
            ended = "done";
            patch({ status: "done" });
            setAnnouncement(plainAnswer(answer));
          }
        },
      });
      if (!result.ok) {
        if (result.kind === "offline") {
          patch({ status: "offline" });
          setAnnouncement("The assistant is offline right now.");
        } else if (result.kind === "rate_limited") {
          const minutes = retryMinutes(result.retryAfter);
          patch({ status: "rate_limited", minutes });
          setAnnouncement(rateLimitCopy(minutes));
        } else {
          ended = "error";
        }
      } else if (!ended) {
        // The stream closed without saying it was finished.
        ended = "error";
      }
    } catch {
      // A reply that already finished stays finished, whatever the socket
      // does afterwards.
      if (!ended && ctrl.signal.aborted) {
        // "New conversation" also aborts, and has already cleared the turn.
        if (controller.current === ctrl) {
          patch({ status: "stopped" });
          setAnnouncement("Stopped.");
        }
      } else if (!ended) {
        ended = "error";
      }
    } finally {
      if (ended === "error") {
        patch({ status: "error" });
        setAnnouncement(ERROR_COPY);
      }
      // After "New conversation" another question may already be running.
      if (controller.current === ctrl) {
        controller.current = null;
        // Stop is about to go away; do not let it take keyboard focus along.
        if (document.activeElement === stopRef.current) focusLog();
        setBusy(false);
      }
    }
  }, []);

  const stop = () => {
    controller.current?.abort();
    focusLog();
  };

  const reset = () => {
    controller.current?.abort();
    controller.current = null;
    setBusy(false);
    setTurns([]);
    setDraft("");
    writeSession(CONVERSATION_KEY, null);
    writeSession(TRANSCRIPT_KEY, null);
    setAnnouncement("Started a new conversation.");
    inputRef.current?.focus();
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (busy || !draft.trim()) return;
    void send(draft);
    setDraft("");
  };

  const onInputKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // 229: Safari's Enter that only confirms Japanese or Chinese input.
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    submit();
  };

  // Links inside the panel: on a phone the sheet covers the page, so get it
  // out of the way of where the reader is going.
  const followLink = () => {
    if (isNarrowScreen()) hide(false);
  };

  if (!visible) return null;

  const detail = canSummarise && DETAIL_PAGE.test(pathname);
  const suggestions = detail ? [SUMMARISE, ...SUGGESTIONS.slice(0, 3)] : SUGGESTIONS;
  const ask = (suggestion: string) => {
    if (suggestion === SUMMARISE) void send(`Summarise ${pageTitle(pathname)}`);
    else void send(suggestion);
  };
  const showCount = draft.length >= COUNT_FROM;

  // Portaled to <body>: the page transition leaves a transform on the
  // content wrapper, which would pin a fixed child to the page instead.
  return createPortal(
    <div className="assistant-dock">
      <div
        ref={panelRef}
        id="assistant-panel"
        role="region"
        aria-labelledby="assistant-heading"
        aria-hidden={open ? undefined : true}
        data-lenis-prevent
        className={cn(
          // Phones: a full-width bottom sheet. Larger screens: a bordered
          // panel 12px above the launcher. No shadows; the border carries it.
          // Under the résumé viewer (z-60).
          "fixed inset-x-0 bottom-0 z-[55] flex h-[85dvh] flex-col overflow-hidden rounded-t-[4px] border-t border-text/20 bg-bg pb-[env(safe-area-inset-bottom)] text-text/90",
          "sm:inset-x-auto sm:bottom-[calc(max(1.25rem,env(safe-area-inset-bottom))+3.5rem)] sm:right-6 sm:h-[560px] sm:max-h-[calc(100dvh-104px)] sm:w-[380px] sm:rounded-[4px] sm:border sm:bg-bg/95 sm:pb-0 sm:backdrop-blur-md",
          // A phone on its side: the whole height, or the log has no room.
          "[@media(max-height:480px)]:bottom-2 [@media(max-height:480px)]:h-[calc(100dvh-1rem)] [@media(max-height:480px)]:max-h-none",
          "origin-bottom-right duration-200 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none",
          open
            ? // Visible at once: a panel still hidden on its first frame cannot take focus.
              "transition-[opacity,transform] visible translate-y-0 opacity-100"
            : "transition-[opacity,transform,visibility] invisible pointer-events-none translate-y-2 opacity-0 motion-reduce:translate-y-0",
        )}
      >
        <div className="flex shrink-0 items-start gap-3 border-b border-divider py-3 pl-4 pr-2">
          <div className="min-w-0 flex-1 pt-1">
            <h2 id="assistant-heading" className="t-item">
              Ask about my work
            </h2>
            <p className="mt-1.5 text-sm leading-snug text-text/70 [@media(max-height:480px)]:sr-only">
              I built this assistant to answer questions about my work. It answers from my site, my
              résumé and notes I wrote for it, and links the pages it used.
            </p>
          </div>
          <button
            type="button"
            onClick={() => hide()}
            aria-label="Close"
            title="Close"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[2px] text-text/70 transition-colors duration-150 hover:bg-surface hover:text-text sm:h-9 sm:w-9"
          >
            <X aria-hidden className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div
          ref={logRef}
          id="assistant-log"
          role="group"
          aria-label="Conversation"
          tabIndex={0}
          onScroll={(e) => {
            const el = e.currentTarget;
            pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
          }}
          className="min-h-0 flex-1 overflow-y-auto px-4 py-4 text-[15px] leading-relaxed"
        >
          {turns.length === 0 ? (
            <div>
              <p className="text-sm text-text/70">Try one of these, or ask your own.</p>
              <ul className="mt-3 space-y-2">
                {suggestions.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => ask(s)}
                      disabled={busy}
                      className="w-full rounded-[2px] border border-text/20 px-3 py-2.5 text-left text-sm text-text transition-colors duration-150 hover:border-text/50 hover:bg-surface disabled:opacity-50"
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ol className="space-y-6">
              {turns.map((turn) => (
                <TurnView
                  key={turn.id}
                  turn={turn}
                  busy={busy}
                  onRetry={() => void send(turn.question, turn.id)}
                  onLink={followLink}
                />
              ))}
            </ol>
          )}
        </div>

        <form onSubmit={submit} className="shrink-0 border-t border-divider p-3">
          <label htmlFor="assistant-input" className="sr-only">
            Your question
          </label>
          <textarea
            ref={inputRef}
            id="assistant-input"
            rows={2}
            value={draft}
            maxLength={MAX_MESSAGE}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onInputKey}
            placeholder="Ask a question about my work"
            aria-describedby={showCount ? "assistant-count" : undefined}
            className="block max-h-32 w-full resize-none [@media(max-height:480px)]:h-11 rounded-[2px] border border-text/20 bg-bg px-3 py-2 text-base leading-snug text-text placeholder:text-text/70 hover:border-text/40 focus-visible:border-text/60 sm:text-[15px] [@media(max-height:480px)]:text-base"
          />
          <div className="mt-2 flex items-center gap-2">
            {turns.length > 0 && (
              <button
                type="button"
                onClick={reset}
                className="hit text-sm text-text/70 underline-offset-4 transition-colors hover:text-text hover:underline"
              >
                New conversation
              </button>
            )}
            {showCount && (
              <span id="assistant-count" className="ml-auto text-xs tabular-nums text-text/60">
                {draft.length} of {MAX_MESSAGE}
              </span>
            )}
            <div className={cn("flex gap-2", !showCount && "ml-auto")}>
              {busy && (
                <Button ref={stopRef} type="button" variant="secondary" size="sm" onClick={stop}>
                  Stop
                </Button>
              )}
              <Button type="submit" size="sm" disabled={busy || !draft.trim()}>
                Send
              </Button>
            </div>
          </div>
        </form>

        <div aria-live="polite" className="sr-only">
          {announcement}
        </div>
      </div>

      <Button
        ref={launcherRef}
        type="button"
        variant="secondary"
        onClick={() => (open ? hide() : show())}
        aria-expanded={open}
        aria-controls="assistant-panel"
        aria-label="Ask about my work"
        title={open ? "Close" : "Ask about my work"}
        // Umami reads this on click, before the state flips, so only an
        // opening click is counted, not hiding the panel again.
        data-umami-event={open ? undefined : "chat-open"}
        // The worded pill only fits beside the content column on very wide
        // screens; narrower, it is the same 44px square as back-to-top.
        className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-50 h-11 w-11 border-text/20 bg-bg px-0 sm:right-6 min-[1680px]:w-auto min-[1680px]:px-4"
      >
        {open ? (
          <X aria-hidden className="h-4 w-4" strokeWidth={1.5} />
        ) : (
          <MessageCircleQuestionMark aria-hidden className="h-4 w-4" strokeWidth={1.5} />
        )}
        <RollText className="hidden min-[1680px]:inline-flex">Ask about my work</RollText>
      </Button>
    </div>,
    document.body,
  );
}

const ERROR_COPY = "Something went wrong before the answer finished.";

function rateLimitCopy(minutes: number) {
  // The other limit is per minute, so a wait this long is the daily one.
  if (minutes > 60) {
    return `You've reached today's limit. Try again in ${Math.ceil(minutes / 60)} hours.`;
  }
  return `That's a lot of questions at once. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
}

function TurnView({
  turn,
  busy,
  onRetry,
  onLink,
}: {
  turn: Turn;
  busy: boolean;
  onRetry: () => void;
  onLink: () => void;
}) {
  const working = turn.status === "pending" || turn.status === "streaming";
  return (
    <li>
      <p className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-[2px] bg-surface px-3 py-2 text-text">
        <span className="sr-only">You asked: </span>
        {turn.question}
      </p>
      {turn.notice && <p className="mt-1.5 text-right text-xs text-text/60">{turn.notice}</p>}

      <div className="mt-3 break-words">
        {working && !turn.answer && (
          <p className="text-sm text-text/70">
            {turn.sources.length ? found(turn.sources.length) : LOOKING}
          </p>
        )}
        {turn.answer && <AssistantAnswer text={turn.answer} />}

        {turn.status === "done" && turn.sources.length > 0 && (
          // Kept quiet: one line that opens into the pages, for readers who want to check.
          <details className="assistant-sources mt-3 text-xs text-text/60">
            <summary className="cursor-pointer select-none hover:text-text/80">
              {turn.sources.length === 1 ? "1 source" : `${turn.sources.length} sources`}
            </summary>
            <ul className="mt-1.5 space-y-1 pl-3">
              {turn.sources.map((s) => (
                <li key={s.href}>
                  {s.internal ? (
                    <Link href={s.href} onClick={onLink} className="link-underline">
                      {s.title}
                    </Link>
                  ) : (
                    <a href={s.href} onClick={onLink} className="link-underline">
                      {s.title}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </details>
        )}

        {turn.status === "refused" && turn.refusal && (
          <p className="mt-2 text-text/70">{turn.refusal}</p>
        )}
        {turn.status === "stopped" && <p className="mt-2 text-sm text-text/60">Stopped.</p>}
        {turn.status === "offline" && (
          <p className="text-text/80">
            The assistant is offline right now.{" "}
            <Link
              href={CONTACT_HREF}
              onClick={onLink}
              className="text-link underline underline-offset-4"
              {...contactTag(CONTACT_HREF, "assistant")}
            >
              Get in touch with Mena
            </Link>{" "}
            instead.
          </p>
        )}
        {turn.status === "rate_limited" && (
          <p className="text-text/80">{rateLimitCopy(turn.minutes ?? 1)}</p>
        )}
        {turn.status === "error" && (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="text-sm text-text/70">{ERROR_COPY}</p>
            <button
              type="button"
              onClick={onRetry}
              disabled={busy}
              className="hit text-sm text-link underline underline-offset-4 disabled:opacity-50"
            >
              Try again
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
