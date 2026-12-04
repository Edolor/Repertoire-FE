/**
 * GitHub alert syntax in a blockquote becomes a callout:
 *
 *   > [!NOTE] Optional label
 *   > Body text.
 *
 * NOTE renders as a note; CAVEAT and WARNING as a caveat. Hairlines above and
 * below, a 14px icon beside a mono label, no fill. A plain blockquote stays a
 * quote. At most two callouts per piece, so they keep their weight.
 */
import type { ElementContent, Root } from "hast";
import { el, isBlank, isEl, text, type Element } from "./hast";
import { icon } from "./icons";

const MARKER = /^\s*\[!(NOTE|CAVEAT|WARNING)\][ \t]*([^\n]*)\n?/i;
const ANY_MARKER = /^\s*\[!([A-Za-z]+)\]/;
export const MAX_CALLOUTS = 2;

type Kind = "note" | "caveat";

export function rehypeCallouts() {
  return (tree: Root) => {
    let count = 0;
    tree.children.forEach((node, i) => {
      if (!isEl(node, "blockquote")) return;
      const p = node.children.find((c): c is Element => isEl(c, "p"));
      if (!p) return;
      const head = p.children[0];
      if (head?.type !== "text") return;
      const m = MARKER.exec(head.value);
      if (!m) {
        // Any other alert type would ship as a quote with the marker in it.
        const other = ANY_MARKER.exec(head.value);
        if (other) {
          throw new Error(`Unknown callout [!${other[1]}]: use [!NOTE], [!CAVEAT] or [!WARNING].`);
        }
        return;
      }

      const kind: Kind = m[1].toUpperCase() === "NOTE" ? "note" : "caveat";
      const label = m[2].trim() || (kind === "note" ? "Note" : "Caveat");
      head.value = head.value.slice(m[0].length);
      // A marker line on its own leaves an empty first paragraph.
      if (p.children.every(isBlank)) {
        node.children.splice(node.children.indexOf(p), 1);
      }

      count += 1;
      if (count > MAX_CALLOUTS) {
        throw new Error(`More than ${MAX_CALLOUTS} callouts in one piece; keep the two that matter.`);
      }

      const body = node.children.filter((c) => !isBlank(c)) as ElementContent[];
      tree.children[i] = el(
        "aside",
        { className: ["callout", kind === "note" ? "callout-note" : "callout-caveat"], role: "note", ariaLabel: label },
        [
          el("p", { className: ["callout-label"] }, [
            icon(kind === "note" ? "info" : "triangle-alert", 14),
            el("span", {}, [text(label)]),
          ]),
          el("div", { className: ["callout-body"] }, body),
        ],
      );
    });
  };
}
