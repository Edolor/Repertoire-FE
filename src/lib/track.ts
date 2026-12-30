/**
 * Umami custom events for the steps a visitor takes towards reaching out.
 * Plain clicks are tagged in markup with data-umami-event; this helper is for
 * the rest (a form the server accepted, a command palette action).
 *
 * Event data is limited to short labels such as where on the page something
 * sits. Never pass anything a visitor typed: no name, email or message.
 */

export type ContactEvent =
  | "get-in-touch"
  | "resume-open"
  | "resume-download"
  | "chat-open"
  | "contact-sent";

export type EventData = Record<string, string | number | boolean>;

type Umami = { track: (name: string, data?: EventData) => unknown };

/**
 * Umami's click attributes for a nav link, set only when the link goes to
 * the contact section. Spread onto the element: {...contactTag(href, "header")}.
 */
export function contactTag(href: string, place: string): Record<string, string> {
  if (!href.endsWith("#contact")) return {};
  return { "data-umami-event": "get-in-touch", "data-umami-event-place": place };
}

/** Sends the event when Umami has loaded. Otherwise does nothing; never throws. */
export function track(name: ContactEvent, data?: EventData): void {
  try {
    const umami = (globalThis as { umami?: Partial<Umami> }).umami;
    if (typeof umami?.track !== "function") return;
    const sent = data ? umami.track(name, data) : umami.track(name);
    // The tracker returns a promise; a failed send must not surface as an
    // unhandled rejection.
    if (sent instanceof Promise) sent.catch(() => {});
  } catch {
    // Analytics is never worth breaking the page for.
  }
}
