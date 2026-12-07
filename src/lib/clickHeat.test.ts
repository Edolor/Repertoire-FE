import { describe, expect, it, vi } from "vitest";
import { BATCH_SIZE, HeatRecorder, framed, optedOut, recordable, targetTag } from "./clickHeat";

const click = (n = 0) => ({ x: n, y: n * 10, t: "a" });

describe("HeatRecorder", () => {
  it("sends a batch once it is full", () => {
    const send = vi.fn();
    const r = new HeatRecorder(send);
    for (let i = 0; i < BATCH_SIZE; i++) r.add("/about", 1440, click(i));
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toMatchObject({ path: "/about", w: 1440 });
    expect(send.mock.calls[0][0].clicks).toHaveLength(BATCH_SIZE);
  });

  it("starts a new batch when the page or window width changes", () => {
    const send = vi.fn();
    const r = new HeatRecorder(send);
    r.add("/", 1440, click(1));
    r.add("/about", 1440, click(2));
    r.add("/about", 390, click(3));
    r.flush();
    expect(send.mock.calls.map(([b]) => [b.path, b.w, b.clicks.length])).toEqual([
      ["/", 1440, 1],
      ["/about", 1440, 1],
      ["/about", 390, 1],
    ]);
  });

  it("sends nothing for an empty flush or a private page", () => {
    const send = vi.fn();
    const r = new HeatRecorder(send);
    r.flush();
    r.add("/day-out", 1440, click());
    r.add("/day-out/photos", 1440, click());
    r.flush();
    expect(send).not.toHaveBeenCalled();
    expect(recordable("/day-outing")).toBe(true);
  });
});

describe("optedOut", () => {
  it("honours Do Not Track and Global Privacy Control", () => {
    expect(optedOut({ doNotTrack: "1" } as Navigator)).toBe(true);
    expect(optedOut({ globalPrivacyControl: true } as unknown as Navigator)).toBe(true);
    expect(optedOut({ doNotTrack: "0" } as Navigator)).toBe(false);
  });
});

describe("targetTag", () => {
  it("names the link or button a person meant", () => {
    document.body.innerHTML = '<a href="/x"><span id="inner">Go</span></a><p id="p">text</p>';
    expect(targetTag(document.getElementById("inner"))).toBe("a");
    expect(targetTag(document.getElementById("p"))).toBe("p");
    expect(targetTag(null)).toBe("");
  });
});

describe("framed", () => {
  it("is false for a top-level page and true inside a frame", () => {
    const page = {} as Window;
    expect(framed({ self: page, top: page } as unknown as Window)).toBe(false);
    expect(framed({ self: page, top: {} } as unknown as Window)).toBe(true);
  });

  it("counts an unreadable parent as a frame", () => {
    const win = { self: {} } as Window;
    Object.defineProperty(win, "top", {
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
    expect(framed(win)).toBe(true);
  });
});
