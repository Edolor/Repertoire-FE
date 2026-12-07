/**
 * Anonymous click positions for the owner console's heatmap. Each batch
 * carries the page path, the window width and, per click, x from the
 * window's left edge, y from the page's top and the tag clicked. No ids,
 * no text, no cookies. Visitors who send Do Not Track or Global Privacy
 * Control are never recorded.
 */

export type HeatClick = { x: number; y: number; t: string };
export type HeatBatch = { path: string; w: number; clicks: HeatClick[] };

export const BATCH_SIZE = 10;

// Private pages shared by link are never recorded.
const SKIP_PREFIXES = ["/day-out"];

export function optedOut(nav: Navigator): boolean {
  const n = nav as Navigator & { globalPrivacyControl?: boolean };
  return n.doNotTrack === "1" || n.globalPrivacyControl === true;
}

// A page shown inside another page (the console's heatmap preview frames the
// live site) is the owner looking, not a visitor, so it is never counted.
export function framed(win: Window): boolean {
  try {
    return win.self !== win.top;
  } catch {
    // A cross-origin parent can make top unreadable; that is still a frame.
    return true;
  }
}

export function recordable(path: string): boolean {
  return !SKIP_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}

/** The element a person meant to click: the nearest link or button. */
export function targetTag(target: EventTarget | null): string {
  if (!(target instanceof Element)) return "";
  const meant = target.closest("a, button, [role=button], input, select, textarea, summary");
  return (meant ?? target).tagName.toLowerCase().slice(0, 16);
}

export class HeatRecorder {
  private batch: HeatBatch | null = null;

  constructor(private readonly send: (batch: HeatBatch) => void) {}

  add(path: string, width: number, click: HeatClick) {
    if (!recordable(path)) return;
    if (this.batch && (this.batch.path !== path || this.batch.w !== width)) this.flush();
    if (!this.batch) this.batch = { path, w: width, clicks: [] };
    this.batch.clicks.push(click);
    if (this.batch.clicks.length >= BATCH_SIZE) this.flush();
  }

  flush() {
    const batch = this.batch;
    this.batch = null;
    if (batch && batch.clicks.length) this.send(batch);
  }
}
