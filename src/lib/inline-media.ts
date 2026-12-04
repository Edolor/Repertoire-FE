/**
 * Case-study bodies mark where inline media goes with a paragraph of its own:
 *
 *   [[media:clips]]
 *
 * Markdown leaves that as <p>[[media:clips]]</p>, so the page can cut the
 * compiled HTML at those paragraphs and render a figure or carousel there.
 * Kept free of imports: velite.config.ts uses it at build time too.
 */
export const MARKER_HTML = /<p>\s*\[\[media:([a-z0-9-]+)\]\]\s*<\/p>/g;

export type BodyPart =
  | { type: "html"; html: string }
  | { type: "media"; key: string };

/** Split compiled HTML into prose chunks and media slots, in order. */
export function splitAtMarkers(html: string): BodyPart[] {
  const parts: BodyPart[] = [];
  let last = 0;
  const re = new RegExp(MARKER_HTML.source, "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const at = m.index;
    const before = html.slice(last, at);
    if (before.trim()) parts.push({ type: "html", html: before });
    parts.push({ type: "media", key: m[1] });
    last = at + m[0].length;
  }
  const rest = html.slice(last);
  if (rest.trim()) parts.push({ type: "html", html: rest });
  return parts;
}

/** The keys of every marker in the HTML, in order. */
export const markerKeys = (html: string): string[] =>
  splitAtMarkers(html).flatMap((p) => (p.type === "media" ? [p.key] : []));

/** A src under /live/ is a same-origin page shown in a sandboxed iframe. */
export const isLivePage = (src: string) =>
  src.startsWith("/live/") && src.endsWith(".html");

export const isVideo = (src: string) => /\.(webm|mp4)$/.test(src);

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

type StillSource = Record<
  string,
  { items: { src: string; alt: string; poster?: string; caption?: string }[]; caption?: string }
>;

/**
 * For places that render the compiled HTML as-is (the desktop reader window):
 * each marker becomes the first item's still, so no raw [[media:...]] text
 * shows. A marker with nothing to show is removed.
 */
export function markersAsStills(html: string, inline: StillSource): string {
  return html.replace(new RegExp(MARKER_HTML.source, "g"), (_, key: string) => {
    const media = inline[key];
    const item = media?.items[0];
    if (!item) return "";
    const still = isVideo(item.src) || isLivePage(item.src) ? item.poster : item.src;
    if (!still) return "";
    const caption = media.caption ?? item.caption;
    return (
      `<figure><img src="${escapeHtml(still)}" alt="${escapeHtml(item.alt)}" loading="lazy">` +
      (caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : "") +
      `</figure>`
    );
  });
}
