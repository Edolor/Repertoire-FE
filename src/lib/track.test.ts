import { describe, expect, it, vi } from "vitest";
import { contactTag, track } from "./track";

describe("track", () => {
  it("does nothing when Umami has not loaded", () => {
    vi.stubGlobal("umami", undefined);
    expect(() => track("get-in-touch", { place: "hero" })).not.toThrow();
  });

  it("does nothing when the global has no track function", () => {
    vi.stubGlobal("umami", {});
    expect(() => track("chat-open")).not.toThrow();
  });

  it("sends the event name and its data", () => {
    const send = vi.fn();
    vi.stubGlobal("umami", { track: send });
    track("get-in-touch", { place: "footer" });
    expect(send).toHaveBeenCalledWith("get-in-touch", { place: "footer" });
  });

  it("sends just the name when there is no data", () => {
    const send = vi.fn();
    vi.stubGlobal("umami", { track: send });
    track("contact-sent");
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]).toEqual(["contact-sent"]);
  });

  it("swallows a tracker that throws", () => {
    vi.stubGlobal("umami", {
      track: () => {
        throw new Error("blocked");
      },
    });
    expect(() => track("resume-download")).not.toThrow();
  });

  it("swallows a tracker whose send fails later", async () => {
    const failed = Promise.reject(new Error("offline"));
    const catchSpy = vi.spyOn(failed, "catch");
    vi.stubGlobal("umami", { track: () => failed });
    track("contact-sent");
    expect(catchSpy).toHaveBeenCalled();
    await expect(failed).rejects.toThrow("offline");
  });
});

describe("contactTag", () => {
  it("tags a link to the contact section with where it sits", () => {
    expect(contactTag("/#contact", "header")).toEqual({
      "data-umami-event": "get-in-touch",
      "data-umami-event-place": "header",
    });
  });

  it("leaves other links alone", () => {
    expect(contactTag("/work", "header")).toEqual({});
  });
});
