import { baseURL } from "@/urls";
import { createSseParser, type Frame } from "./sse";

// NEXT_PUBLIC_ASSISTANT_API points a local preview at a backend on this machine;
// the production API only answers pages served from aghoghomena.com.
export const ASSISTANT_URL = `${process.env.NEXT_PUBLIC_ASSISTANT_API || baseURL}/assistant/message/`;
export const MAX_MESSAGE = 2000;

export type Source = { title: string; href: string; internal: boolean };

export type StartResult =
  | { ok: true }
  | { ok: false; kind: "offline" }
  | { ok: false; kind: "rate_limited"; retryAfter: number }
  | { ok: false; kind: "error" };

/**
 * Posts one message and feeds every frame of the reply to `onFrame`. Resolves
 * once the stream has closed, or straight away with the reason the server
 * turned the message down. Network failures and aborts reject.
 */
export async function streamAssistant({
  message,
  conversationId,
  visitorId,
  signal,
  onFrame,
}: {
  message: string;
  conversationId: string | null;
  visitorId: string;
  signal: AbortSignal;
  onFrame: (frame: Frame) => void;
}): Promise<StartResult> {
  const res = await fetch(ASSISTANT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify({ message, conversationId, visitorId }),
    signal,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    if (res.status === 503) return { ok: false, kind: "offline" };
    if (res.status === 429) {
      const fromBody = Number(body?.retryAfter);
      const fromHeader = Number(res.headers.get("Retry-After"));
      const retryAfter =
        fromBody > 0 ? fromBody : fromHeader > 0 ? fromHeader : 60;
      return { ok: false, kind: "rate_limited", retryAfter };
    }
    return { ok: false, kind: "error" };
  }
  if (!res.body) return { ok: false, kind: "error" };

  const parser = createSseParser(onFrame);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    parser.push(decoder.decode(value, { stream: true }));
  }
  parser.push(decoder.decode());
  parser.end();
  return { ok: true };
}

const SITE_HOSTS = new Set(["aghoghomena.com", "www.aghoghomena.com"]);
const ROOM_HOST = "room.aghoghomena.com";

/**
 * The server only sends links to this site and the reading room, but the
 * client checks again: anything else is dropped. Site links become relative
 * paths so they route inside the app.
 */
export function cleanSources(raw: unknown): Source[] {
  if (!Array.isArray(raw)) return [];
  const out: Source[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const { title, url } = item as { title?: unknown; url?: unknown };
    if (typeof title !== "string" || !title.trim() || typeof url !== "string") continue;
    // Page titles carry the site name ("Inlet | Aghoghomena Akasukpe"); the panel already says whose site it is.
    const label = title.replace(/\s*\|\s*Aghoghomena Akasukpe\s*$/i, "").trim() || title.trim();
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      continue;
    }
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) continue;
    let source: Source;
    if (SITE_HOSTS.has(parsed.hostname)) {
      // "//other.example/x" is a path here but another site as a link.
      if (parsed.pathname.startsWith("//")) continue;
      const href = `${parsed.pathname}${parsed.search}${parsed.hash}`;
      source = { title: label, href, internal: true };
    } else if (parsed.hostname === ROOM_HOST) {
      source = { title: label, href: parsed.href, internal: false };
    } else {
      continue;
    }
    if (seen.has(source.href)) continue;
    seen.add(source.href);
    out.push(source);
    if (out.length === 4) break;
  }
  return out;
}

const NOTICE_KINDS: Record<string, string> = {
  email: "email address",
  phone: "phone number",
  url: "link",
};

/** "redacted: email" becomes a plain note; anything unknown gets a general one. */
export function describeNotice(notice: string): string | null {
  const match = /^redacted:\s*(.+)$/i.exec(notice.trim());
  if (!match) return null;
  const kinds = match[1]
    .split(/[,\s]+/)
    .map((k) => k.toLowerCase())
    .filter(Boolean);
  if (kinds.length === 1 && NOTICE_KINDS[kinds[0]]) {
    return `Your ${NOTICE_KINDS[kinds[0]]} was removed before the assistant read it.`;
  }
  return "Some personal details were removed before the assistant read them.";
}

export function retryMinutes(seconds: number) {
  return Math.max(1, Math.ceil(seconds / 60));
}
