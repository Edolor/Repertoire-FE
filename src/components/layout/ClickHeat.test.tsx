import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClickHeat } from "./ClickHeat";

type ClickListener = (event: Partial<MouseEvent>) => void;
let clickListener: ClickListener | undefined;

// jsdom marks every script-made event untrusted and will not let a test
// change that, so the test calls the recorder's listener with a plain event.
function trustedClick(target: Element, x: number, y: number, detail = 1) {
  clickListener?.({ isTrusted: true, clientX: x, clientY: y, target, detail });
}

function flushNow() {
  Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
  Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
}

describe("ClickHeat", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NEXT_PUBLIC_CLICK_HEATMAP", "true");
    document.body.innerHTML = '<button id="b">Hi</button>';
    clickListener = undefined;
    const add = document.addEventListener.bind(document);
    vi.spyOn(document, "addEventListener").mockImplementation((type, listener, options) => {
      if (type === "click") clickListener = listener as unknown as ClickListener;
      add(type, listener, options);
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("posts clicks when the page is hidden", () => {
    render(<ClickHeat />);
    trustedClick(document.getElementById("b")!, 100, 50);
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.aghoghomena.com/analytics/clicks/");
    expect(init).toMatchObject({ method: "POST", credentials: "omit", keepalive: true });
    expect(JSON.parse(init.body)).toEqual({
      path: "/",
      w: window.innerWidth,
      clicks: [{ x: 100, y: 50, t: "button" }],
    });
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
  });

  it("ignores clicks made by scripts", () => {
    render(<ClickHeat />);
    document.getElementById("b")!.click();
    cleanup();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does nothing unless switched on", () => {
    vi.stubEnv("NEXT_PUBLIC_CLICK_HEATMAP", "");
    render(<ClickHeat />);
    cleanup();
    expect(clickListener).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does nothing for a visitor who sends Do Not Track", () => {
    Object.defineProperty(navigator, "doNotTrack", { value: "1", configurable: true });
    try {
      render(<ClickHeat />);
      trustedClick(document.getElementById("b")!, 1, 1);
      cleanup();
      expect(clickListener).toBeUndefined();
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      delete (navigator as unknown as Record<string, unknown>).doNotTrack;
    }
  });

  it("records nothing when the page is shown inside a frame", () => {
    vi.spyOn(window, "top", "get").mockReturnValue({} as Window);
    render(<ClickHeat />);
    expect(clickListener).toBeUndefined();
  });

  it("ignores clicks made from the keyboard", () => {
    render(<ClickHeat />);
    // Enter or Space on a link or button fires a click with detail 0 at 0,0.
    trustedClick(document.getElementById("b")!, 0, 0, 0);
    flushNow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ignores clicks inside the assistant panel", () => {
    document.body.innerHTML = '<div id="assistant-panel" role="region"><button id="s">Send</button></div>';
    render(<ClickHeat />);
    trustedClick(document.getElementById("s")!, 10, 10);
    flushNow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ignores clicks inside a dialog", () => {
    document.body.innerHTML = '<div role="dialog"><button id="d">Close</button></div>';
    render(<ClickHeat />);
    trustedClick(document.getElementById("d")!, 10, 10);
    flushNow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ignores clicks while the desktop skin is on", () => {
    document.documentElement.classList.add("os-mode");
    try {
      render(<ClickHeat />);
      trustedClick(document.getElementById("b")!, 10, 10);
      flushNow();
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      document.documentElement.classList.remove("os-mode");
    }
  });
});
