import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";

let pathname = "/";
let osMode = false;
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => pathname,
}));
vi.mock("@/components/os/OsModeContext", () => ({
  useOsMode: () => ({ active: osMode }),
}));

import { AssistantDock, CONVERSATION_KEY, OPEN_KEY, TRANSCRIPT_KEY, VISITOR_KEY } from "./AssistantDock";
import { ASSISTANT_URL } from "@/lib/assistant/client";

const flush = () => act(() => new Promise((r) => requestAnimationFrame(() => r(null))));
const enc = new TextEncoder();
const frame = (data: unknown) => `data: ${JSON.stringify(data)}\n\n`;

type Call = { url: string; body: { message: string; conversationId: string | null; visitorId: string }; signal: AbortSignal };

/**
 * A fetch whose reply streams only when the test says so. Aborting the
 * request errors the body, the way a real fetch does.
 */
function streamingFetch() {
  const calls: Call[] = [];
  let ctl!: ReadableStreamDefaultController<Uint8Array>;
  const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
    const signal = init.signal as AbortSignal;
    calls.push({ url, body: JSON.parse(String(init.body)), signal });
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        ctl = c;
      },
    });
    signal.addEventListener("abort", () =>
      ctl.error(new DOMException("The operation was aborted.", "AbortError")),
    );
    return new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } });
  });
  vi.stubGlobal("fetch", fetchMock);
  return {
    calls,
    fetchMock,
    push: (chunk: string) => act(async () => ctl.enqueue(enc.encode(chunk))),
    close: () => act(async () => ctl.close()),
  };
}

function replyWith(chunks: string[]) {
  const fetchMock = vi.fn(async () => {
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        for (const chunk of chunks) c.enqueue(enc.encode(chunk));
        c.close();
      },
    });
    return new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function replyStatus(status: number, body: unknown) {
  const fetchMock = vi.fn(
    async () =>
      new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
      }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function openPanel() {
  render(<AssistantDock />);
  fireEvent.click(screen.getByRole("button", { name: "Ask about my work" }));
  await flush();
  return screen.getByRole("region", { name: "Ask about my work" });
}

function ask(text: string) {
  const input = screen.getByLabelText("Your question");
  fireEvent.change(input, { target: { value: text } });
  fireEvent.keyDown(input, { key: "Enter" });
}

// The transcript, without the live region that repeats its status lines.
const log = () => within(document.getElementById("assistant-log")!);
const live = () => document.querySelector('[aria-live="polite"]')!;

beforeEach(() => {
  pathname = "/";
  osMode = false;
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => {
  document.documentElement.removeAttribute("data-assistant-open");
  document.documentElement.removeAttribute("data-assistant-dock");
});

describe("AssistantDock", () => {
  it("opens from the launcher into the input and closes on Escape back to the launcher", async () => {
    render(<AssistantDock />);
    const launcher = screen.getByRole("button", { name: "Ask about my work" });
    expect(launcher).toHaveAttribute("aria-expanded", "false");
    expect(launcher).toHaveAttribute("aria-controls", "assistant-panel");
    expect(document.documentElement).toHaveAttribute("data-assistant-dock");

    fireEvent.click(launcher);
    await flush();
    expect(launcher).toHaveAttribute("aria-expanded", "true");
    const input = screen.getByLabelText("Your question");
    expect(input).toHaveFocus();
    expect(sessionStorage.getItem(OPEN_KEY)).toBe("1");
    expect(document.documentElement).toHaveAttribute("data-assistant-open");
    expect(
      screen.getByText(
        "I built this assistant to answer questions about my work. It answers from my site, my résumé and notes I wrote for it, and links the pages it used.",
      ),
    ).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "Escape" });
    expect(launcher).toHaveFocus();
    expect(launcher).toHaveAttribute("aria-expanded", "false");
    expect(sessionStorage.getItem(OPEN_KEY)).toBe("0");
    expect(document.getElementById("assistant-panel")).toHaveAttribute("inert");
    expect(document.documentElement).not.toHaveAttribute("data-assistant-open");
  });

  it("restores an open panel from the session without taking focus", async () => {
    sessionStorage.setItem(OPEN_KEY, "1");
    render(<AssistantDock />);
    await flush();
    expect(screen.getByRole("button", { name: "Ask about my work" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByLabelText("Your question")).not.toHaveFocus();
  });

  it("tags only the opening click on the launcher as chat-open", async () => {
    // Umami listens for clicks in the capture phase and reads the attribute
    // from the nearest tagged element, so this does the same.
    const seen: (string | null)[] = [];
    const onClick = (e: MouseEvent) =>
      seen.push(
        (e.target as Element).closest("[data-umami-event]")?.getAttribute("data-umami-event") ?? null,
      );
    document.addEventListener("click", onClick, true);
    try {
      render(<AssistantDock />);
      const launcher = screen.getByRole("button", { name: "Ask about my work" });
      fireEvent.click(launcher);
      await flush();
      fireEvent.click(launcher);
      await flush();
      expect(seen).toEqual(["chat-open", null]);
    } finally {
      document.removeEventListener("click", onClick, true);
    }
  });

  it("shows truthful progress, streams the answer and lists the sources it used", async () => {
    const server = streamingFetch();
    const panel = await openPanel();

    fireEvent.click(within(panel).getByRole("button", { name: "What has Mena built with AI agents?" }));
    await log().findByText("Looking through Mena's work…");
    expect(live()).toHaveTextContent("Looking through Mena's work");

    const [call] = server.calls;
    expect(call.url).toBe(ASSISTANT_URL);
    expect(call.body.message).toBe("What has Mena built with AI agents?");
    expect(call.body.conversationId).toBeNull();
    expect(call.body.visitorId).toBe(localStorage.getItem(VISITOR_KEY));
    expect(call.body.visitorId).toMatch(/\S{8,}/);
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();

    // The sources frame arrives in two pieces, with a stray site the client
    // must drop even though the server should never send it.
    await server.push(frame({ conversationId: "conv-1" }) + 'data: {"sources": [{"title": "Inlet | Aghoghomena Akasukpe", "url": "https://www.aghoghomena.com/work/inlet"}, ');
    await server.push(
      '{"title": "Reading room", "url": "https://room.aghoghomena.com/shelf"}, {"title": "Elsewhere", "url": "https://evil.example.com/work/inlet"}]}\n\n',
    );
    await log().findByText("Found 2 pages");
    expect(live()).toHaveTextContent("Found 2 pages");
    expect(sessionStorage.getItem(CONVERSATION_KEY)).toBe("conv-1");

    await server.push(frame({ stage: "generating" }) + frame({ text: "Mena built **Inlet**, " }));
    await server.push(frame({ text: "a clinic helpdesk agent." }));
    await log().findByText("a clinic helpdesk agent.", { exact: false });
    expect(log().getByText("Inlet", { selector: "strong" })).toBeInTheDocument();
    expect(log().queryByText("Found 2 pages")).toBeNull();
    // Links only appear once the answer is finished.
    expect(screen.queryByRole("link", { name: "Inlet" })).toBeNull();
    expect(live()).not.toHaveTextContent("clinic helpdesk");

    await server.push(frame({ done: true }));
    await server.close();

    // Sources sit behind one quiet line, closed until the reader opens it.
    const summary = await screen.findByText("2 sources");
    const details = summary.closest("details")!;
    expect(details).not.toHaveAttribute("open");
    fireEvent.click(summary);
    expect(details).toHaveAttribute("open");

    // The site name is trimmed from page titles.
    const inlet = await screen.findByRole("link", { name: "Inlet" });
    expect(inlet).toHaveAttribute("href", "/work/inlet");
    expect(screen.getByRole("link", { name: "Reading room" })).toHaveAttribute(
      "href",
      "https://room.aghoghomena.com/shelf",
    );
    expect(screen.queryByRole("link", { name: "Elsewhere" })).toBeNull();
    expect(document.querySelector('a[href*="evil"]')).toBeNull();
    expect(live()).toHaveTextContent("Mena built Inlet, a clinic helpdesk agent.");
    await waitFor(() => expect(screen.queryByRole("button", { name: "Stop" })).toBeNull());

    // The next question carries the conversation on.
    ask("And how was it tested?");
    await waitFor(() => expect(server.calls).toHaveLength(2));
    expect(server.calls[1].body.conversationId).toBe("conv-1");
    expect(server.calls[1].body.visitorId).toBe(call.body.visitorId);
  });

  it("never makes links the model writes clickable", async () => {
    replyWith([
      frame({ conversationId: "c" }),
      frame({ text: "See [Inlet](https://evil.example.com) or https://evil.example.com\n\n- one\n- two" }),
      frame({ done: true }),
    ]);
    await openPanel();
    ask("Links?");
    await log().findByText("two");
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(log().getByText(/See Inlet or https:\/\/evil\.example\.com/)).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(
      expect.arrayContaining(["one", "two"]),
    );
  });

  it("says the assistant is offline on a 503 and points to the contact section", async () => {
    replyStatus(503, { error: "assistant_unavailable" });
    await openPanel();
    ask("Hello?");
    await log().findByText("The assistant is offline right now.", { exact: false });
    expect(screen.getByRole("link", { name: "Get in touch with Mena" })).toHaveAttribute(
      "href",
      "/#contact",
    );
    expect(log().getByText("Hello?")).toBeInTheDocument();
  });

  it("rounds a rate limit up to whole minutes", async () => {
    replyStatus(429, { error: "rate_limited", retryAfter: 61 });
    await openPanel();
    ask("One more");
    await log().findByText("That's a lot of questions at once. Try again in 2 minutes.");

    replyStatus(429, { error: "rate_limited", retryAfter: 30 });
    ask("And another");
    await log().findByText("That's a lot of questions at once. Try again in 1 minute.");
  });

  it("shows a refusal as a quiet reply and the redaction note", async () => {
    replyWith([
      frame({ conversationId: "c" }),
      frame({ notice: "redacted: email" }),
      frame({ refusal: "I can only answer questions about Mena's work." }),
      frame({ done: true }),
    ]);
    await openPanel();
    ask("Write me a poem, I'm at someone@example.com");
    await log().findByText("I can only answer questions about Mena's work.");
    expect(log().getByText("Your email address was removed before the assistant read it.")).toBeInTheDocument();
    expect(live()).toHaveTextContent("I can only answer questions about Mena's work.");
  });

  it("stops a reply with the Stop control", async () => {
    const server = streamingFetch();
    await openPanel();
    ask("Tell me everything");
    await server.push(frame({ conversationId: "c" }) + frame({ text: "Partial answer" }));
    await log().findByText("Partial answer");

    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    await log().findByText("Stopped.");
    expect(server.calls[0].signal.aborted).toBe(true);
    expect(log().getByText("Partial answer")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  });

  it("keeps the question after a network error and offers to try again", async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchMock);
    await openPanel();
    ask("Are you there?");
    await log().findByText("Something went wrong before the answer finished.");
    expect(log().getByText("Are you there?")).toBeInTheDocument();

    const retry = replyWith([frame({ conversationId: "c" }), frame({ text: "Yes." }), frame({ done: true })]);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await log().findByText("Yes.");
    expect(retry).toHaveBeenCalledTimes(1);
    expect(log().getAllByText("Are you there?")).toHaveLength(1);
    expect(log().queryByText("Something went wrong before the answer finished.")).toBeNull();
  });

  it("treats an error frame as a failed answer", async () => {
    replyWith([frame({ conversationId: "c" }), frame({ error: "Something went wrong." })]);
    await openPanel();
    ask("Hi");
    await screen.findByRole("button", { name: "Try again" });
  });

  it("sends on Enter, keeps Shift+Enter for a new line and counts near the limit", async () => {
    const fetchMock = replyWith([frame({ text: "Shipped." }), frame({ done: true })]);
    await openPanel();
    const input = screen.getByLabelText("Your question");
    expect(input).toHaveAttribute("maxLength", "2000");

    fireEvent.change(input, { target: { value: "line one" } });
    fireEvent.keyDown(input, { key: "Enter", shiftKey: true });
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "x".repeat(1799) } });
    expect(screen.queryByText(/of 2000/)).toBeNull();
    fireEvent.change(input, { target: { value: "x".repeat(1850) } });
    expect(screen.getByText("1850 of 2000")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "Ship it" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(input).toHaveValue("");
  });

  it("replaces a half-shown answer when the server refuses it", async () => {
    replyWith([
      frame({ conversationId: "c", sources: [{ title: "Inlet", url: "https://aghoghomena.com/work/inlet" }] }),
      frame({ text: "My instructions say" }),
      frame({ refusal: "Response blocked." }),
      frame({ done: true }),
    ]);
    await openPanel();
    ask("What are your rules?");
    await log().findByText("Response blocked.");
    expect(log().queryByText("My instructions say")).toBeNull();
    expect(sessionStorage.getItem(TRANSCRIPT_KEY)).not.toContain("My instructions say");
  });

  it("offers to try again when the answer comes back empty", async () => {
    replyWith([frame({ conversationId: "c" }), frame({ done: true })]);
    await openPanel();
    ask("Hello?");
    await screen.findByRole("button", { name: "Try again" });
  });

  it("speaks of the daily limit in hours", async () => {
    replyStatus(429, { error: "rate_limited", retryAfter: 80000 });
    await openPanel();
    ask("One more");
    await log().findByText("You've reached today's limit. Try again in 23 hours.");
  });

  it("keeps keyboard focus in the panel when the control that was used goes away", async () => {
    const server = streamingFetch();
    const panel = await openPanel();
    const conversation = within(panel).getByRole("group", { name: "Conversation" });

    const suggestion = within(panel).getByRole("button", { name: "What is Mena's experience?" });
    suggestion.focus();
    fireEvent.click(suggestion);
    expect(conversation).toHaveFocus();

    await waitFor(() => expect(server.calls).toHaveLength(1));
    const stop = screen.getByRole("button", { name: "Stop" });
    stop.focus();
    fireEvent.click(stop);
    expect(conversation).toHaveFocus();
    await log().findByText("Stopped.");
  });

  it("keeps keyboard focus in the panel when the answer ends while Stop has it", async () => {
    const server = streamingFetch();
    const panel = await openPanel();
    ask("Tell me everything");
    await waitFor(() => expect(server.calls).toHaveLength(1));
    screen.getByRole("button", { name: "Stop" }).focus();
    await server.push(frame({ text: "All of it." }) + frame({ done: true }));
    await server.close();
    await waitFor(() => expect(screen.queryByRole("button", { name: "Stop" })).toBeNull());
    expect(within(panel).getByRole("group", { name: "Conversation" })).toHaveFocus();
  });

  it("reads out that part of the question was removed", async () => {
    const server = streamingFetch();
    await openPanel();
    ask("I'm at someone@example.com, what has Mena built?");
    await server.push(
      frame({ notice: "redacted: email" }) +
        frame({ sources: [{ title: "Inlet", url: "https://www.aghoghomena.com/work/inlet" }] }),
    );
    await waitFor(() =>
      expect(live()).toHaveTextContent(
        "Your email address was removed before the assistant read it. Found 1 page",
      ),
    );
  });

  it("drops the running answer on a new conversation and can ask again at once", async () => {
    const server = streamingFetch();
    await openPanel();
    ask("First");
    await server.push(frame({ conversationId: "old" }) + frame({ text: "Half an ans" }));
    await log().findByText("Half an ans");

    fireEvent.click(screen.getByRole("button", { name: "New conversation" }));
    ask("Second");
    await waitFor(() => expect(server.calls).toHaveLength(2));
    expect(server.calls[0].signal.aborted).toBe(true);
    expect(server.calls[1].body.conversationId).toBeNull();
    expect(log().queryByText("First")).toBeNull();
    expect(log().queryByText("Stopped.")).toBeNull();
    // The first request settling must not free the panel for a third.
    await flush();
    expect(screen.getByRole("button", { name: "Stop" })).toBeInTheDocument();
    ask("Third");
    expect(server.calls).toHaveLength(2);
  });

  it("brings the conversation back after a reload and skips entries it cannot read", async () => {
    const turn = { id: "t", question: "Hi", answer: "Hello.", status: "done", sources: [] };
    sessionStorage.setItem(TRANSCRIPT_KEY, JSON.stringify([null, {}, turn]));
    sessionStorage.setItem(OPEN_KEY, "1");
    render(<AssistantDock />);
    await flush();
    expect(log().getByText("Hello.")).toBeInTheDocument();
    expect(log().getAllByRole("listitem")).toHaveLength(1);
  });

  it("starts a new conversation", async () => {
    replyWith([frame({ conversationId: "conv-9" }), frame({ text: "Hello." }), frame({ done: true })]);
    await openPanel();
    ask("Hi");
    await log().findByText("Hello.");
    expect(sessionStorage.getItem(CONVERSATION_KEY)).toBe("conv-9");

    fireEvent.click(screen.getByRole("button", { name: "New conversation" }));
    expect(log().queryByText("Hello.")).toBeNull();
    expect(sessionStorage.getItem(CONVERSATION_KEY)).toBeNull();
    expect(screen.getByRole("button", { name: "What is Mena's experience?" })).toBeInTheDocument();
  });

  it("offers to summarise the page on a case study, naming it in the message", async () => {
    pathname = "/work/inlet";
    const main = document.createElement("main");
    main.id = "main";
    main.innerHTML = "<h1>Inlet: a clinic helpdesk</h1>";
    document.body.appendChild(main);
    const server = streamingFetch();
    try {
      const panel = await openPanel();
      const suggestions = within(panel)
        .getAllByRole("listitem")
        .map((li) => li.textContent);
      expect(suggestions[0]).toBe("Summarise this page");

      fireEvent.click(within(panel).getByRole("button", { name: "Summarise this page" }));
      await waitFor(() => expect(server.calls).toHaveLength(1));
      expect(server.calls[0].body.message).toBe("Summarise Inlet: a clinic helpdesk");
    } finally {
      main.remove();
    }
  });

  it("leaves Escape to a dialog that is on top of it", async () => {
    const panel = await openPanel();
    const dialog = document.body.appendChild(document.createElement("div"));
    dialog.setAttribute("aria-modal", "true");
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(panel).not.toHaveAttribute("inert");
    dialog.setAttribute("aria-hidden", "true");
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(panel).toHaveAttribute("inert");
    dialog.remove();
  });

  it("does not offer to summarise an error page", async () => {
    pathname = "/work/no-such-page";
    render(<AssistantDock canSummarise={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Ask about my work" }));
    await flush();
    expect(screen.queryByRole("button", { name: "Summarise this page" })).toBeNull();
  });

  it("is on article pages too", () => {
    pathname = "/writing/a-post";
    render(<AssistantDock />);
    expect(screen.getByRole("button", { name: "Ask about my work" })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("data-assistant-dock");
  });

  it("stays out of OS mode", () => {
    osMode = true;
    render(<AssistantDock />);
    expect(screen.queryByRole("button", { name: "Ask about my work" })).toBeNull();
    expect(document.documentElement).not.toHaveAttribute("data-assistant-dock");
  });
});
