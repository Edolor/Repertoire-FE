import { describe, expect, it } from "vitest";
import { createSseParser, type Frame } from "./sse";

function collect() {
  const frames: Frame[] = [];
  const parser = createSseParser((f) => frames.push(f));
  return { frames, parser };
}

describe("createSseParser", () => {
  it("joins a frame split across chunks", () => {
    const { frames, parser } = collect();
    parser.push('data: {"te');
    expect(frames).toEqual([]);
    parser.push('xt": "Hel');
    parser.push('lo"}\n\n');
    expect(frames).toEqual([{ text: "Hello" }]);
  });

  it("reads several frames from one chunk", () => {
    const { frames, parser } = collect();
    parser.push(
      'data: {"conversationId": "c1"}\n\ndata: {"stage": "generating"}\n\ndata: {"text": "Hi"}\n\n',
    );
    expect(frames).toEqual([
      { conversationId: "c1" },
      { stage: "generating" },
      { text: "Hi" },
    ]);
  });

  it("keeps a trailing partial line until the rest arrives or the stream ends", () => {
    const { frames, parser } = collect();
    parser.push('data: {"text": "a"}\n\ndata: {"done": tr');
    expect(frames).toEqual([{ text: "a" }]);
    parser.push("ue}");
    expect(frames).toHaveLength(1);
    parser.end();
    expect(frames).toEqual([{ text: "a" }, { done: true }]);
  });

  it("handles CRLF line endings, including a CR at the end of a chunk", () => {
    const { frames, parser } = collect();
    parser.push('data: {"text": "a"}\r');
    parser.push('\n\r\ndata: {"text": "b"}\r\n\r\n');
    expect(frames).toEqual([{ text: "a" }, { text: "b" }]);
  });

  it("ignores lines that are not JSON objects, comments and other fields", () => {
    const { frames, parser } = collect();
    parser.push(
      [
        ": keep-alive",
        "event: message",
        "data: not json",
        "data: [1, 2]",
        "data: 42",
        "data:",
        'data:{"text": "ok"}',
        "",
        "",
      ].join("\n"),
    );
    expect(frames).toEqual([{ text: "ok" }]);
  });
});
