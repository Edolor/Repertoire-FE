/**
 * An H2 that reads "Key takeaways" followed by a list: the list becomes a
 * numbered takeaways block (hanging mono numerals, hairlines, no box).
 */
import type { Root } from "hast";
import { addClass, isEl, nextSibling, textOf } from "./hast";

export const TAKEAWAYS_HEADING = /^key takeaways$/i;

export function rehypeTakeaways() {
  return (tree: Root) => {
    tree.children.forEach((node, i) => {
      if (!isEl(node, "h2") || !TAKEAWAYS_HEADING.test(textOf(node))) return;
      const next = nextSibling(tree, i);
      if (!next || !isEl(next.node, "ul", "ol")) return;
      addClass(node, "takeaways-heading");
      addClass(next.node, "takeaways");
    });
  };
}
