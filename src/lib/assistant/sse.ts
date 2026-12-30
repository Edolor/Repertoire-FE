/**
 * Line parser for the assistant's event stream. The endpoint is a POST, so
 * EventSource is out; the body comes in as arbitrary chunks and this turns
 * them back into frames. Every `data:` line carries one complete JSON object,
 * so each line is parsed on its own. Comments, other fields and lines that are
 * not JSON objects are skipped.
 */
export type Frame = Record<string, unknown>;

export function createSseParser(onFrame: (frame: Frame) => void) {
  let buffer = "";

  const line = (raw: string) => {
    if (!raw.startsWith("data:")) return;
    let value = raw.slice(5);
    if (value.startsWith(" ")) value = value.slice(1);
    if (!value) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(value);
    } catch {
      return;
    }
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      onFrame(parsed as Frame);
    }
  };

  return {
    push(chunk: string) {
      buffer += chunk;
      for (;;) {
        const i = buffer.search(/[\r\n]/);
        if (i === -1) return;
        // A lone \r at the very end may be the first half of \r\n; wait.
        if (buffer[i] === "\r" && i === buffer.length - 1) return;
        const step = buffer[i] === "\r" && buffer[i + 1] === "\n" ? 2 : 1;
        line(buffer.slice(0, i));
        buffer = buffer.slice(i + step);
      }
    },
    /** The stream closed: whatever is left is the last line. */
    end() {
      const rest = buffer.replace(/\r$/, "");
      buffer = "";
      if (rest) line(rest);
    },
  };
}
