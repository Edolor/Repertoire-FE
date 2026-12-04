import { describe, it, expect } from "vitest";
import {
  splitAtMarkers,
  markerKeys,
  isLivePage,
  isVideo,
} from "@/lib/inline-media";

describe("splitAtMarkers", () => {
  it("returns the whole body as one chunk when there is no marker", () => {
    const html = "<h2>Context</h2>\n<p>Plain text.</p>";
    expect(splitAtMarkers(html)).toEqual([{ type: "html", html }]);
  });

  it("cuts at each marker paragraph and keeps the order", () => {
    const html =
      "<p>One.</p>\n<p>[[media:first]]</p>\n<p>Two.</p>\n<p>[[media:second-2]]</p>\n<p>Three.</p>";
    expect(splitAtMarkers(html)).toEqual([
      { type: "html", html: "<p>One.</p>\n" },
      { type: "media", key: "first" },
      { type: "html", html: "\n<p>Two.</p>\n" },
      { type: "media", key: "second-2" },
      { type: "html", html: "\n<p>Three.</p>" },
    ]);
  });

  it("drops empty chunks around markers at the edges and back to back", () => {
    const html = "<p>[[media:a]]</p>\n<p>[[media:b]]</p>\n";
    expect(splitAtMarkers(html)).toEqual([
      { type: "media", key: "a" },
      { type: "media", key: "b" },
    ]);
  });

  it("tolerates whitespace inside the marker paragraph", () => {
    expect(splitAtMarkers("<p> [[media:x]]\n</p>")).toEqual([
      { type: "media", key: "x" },
    ]);
  });

  it("leaves a marker alone when it shares a paragraph with other text", () => {
    const html = "<p>See [[media:x]] below.</p>";
    expect(splitAtMarkers(html)).toEqual([{ type: "html", html }]);
  });

  it("ignores markers with characters outside the key format", () => {
    const html = "<p>[[media:Bad Key]]</p>";
    expect(splitAtMarkers(html)).toEqual([{ type: "html", html }]);
  });

  it("gives the same result when called twice (no shared regex state)", () => {
    const html = "<p>a</p><p>[[media:k]]</p><p>b</p>";
    expect(splitAtMarkers(html)).toEqual(splitAtMarkers(html));
  });
});

describe("markerKeys", () => {
  it("lists the keys in body order, repeats included", () => {
    expect(
      markerKeys("<p>[[media:b]]</p><p>x</p><p>[[media:a]]</p><p>[[media:b]]</p>"),
    ).toEqual(["b", "a", "b"]);
  });
});

describe("media kinds", () => {
  it("treats only .html under /live/ as a live page", () => {
    expect(isLivePage("/live/demo/index.html")).toBe(true);
    expect(isLivePage("/live/demo/poster.webp")).toBe(false);
    expect(isLivePage("/media/work/demo/page.html")).toBe(false);
  });

  it("treats mp4 and webm as video", () => {
    expect(isVideo("/media/work/a/clip.mp4")).toBe(true);
    expect(isVideo("/media/work/a/clip.webm")).toBe(true);
    expect(isVideo("/media/work/a/still.webp")).toBe(false);
  });
});
