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
import { el, isEl, text, type Element } from "./hast";
import { icon } from "./icons";

const MARKER = /^\s*\[!(NOTE|CAVEAT|WARNING)\][ \t]*([^\n]*)\n?/i;
export const MAX_CALLOUTS = 2;

type Kind = "note" | "caveat";

function firstText(p: Element): { node: { value: string }; index: number } | null {
  const first = p.children[0];
  if (first?.type === "text") return { node: first, index: 0 };
  return null;
}

export function rehypeCallouts() {
  return (tree: Root) => {
    let count = 0;
    tree.children.forEach((node, i) => {
      if (!isEl(node, "blockquote")) return;
      const p = node.children.find((c): c is Element => isEl(c, "p"));
      if (!p) return;
      const head = firstText(p);
      const m = head && MARKER.exec(head.node.value);
      if (!head || !m) return;

      const kind: Kind = m[1].toUpperCase() === "NOTE" ? "note" : "caveat";
      const label = m[2].trim() || (kind === "note" ? "Note" : "Caveat");
      head.node.value = head.node.value.slice(m[0].length);
      // A marker line on its own leaves an empty first paragraph.
      if (!p.children.some((c) => c.type !== "text" || c.value.trim())) {
        node.children.splice(node.children.indexOf(p), 1);
      }

      count += 1;
      if (count > MAX_CALLOUTS) {
        throw new Error(`More than ${MAX_CALLOUTS} callouts in one piece; keep the two that matter.`);
      }

      const body = node.children.filter(
        (c) => !(c.type === "text" && !c.value.trim()),
      ) as ElementContent[];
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
