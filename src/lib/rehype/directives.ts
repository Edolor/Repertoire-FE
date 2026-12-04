/**
 * Runs after the chart and flow plugins. A {chart ...} or {flow ...} line
 * they did not use (a typo, or not right under its table or list) would
 * otherwise ship as literal text, so it stops the build instead.
 */
import type { Root } from "hast";
import { textOf, walk } from "./hast";

const STRAY = /^\{\s*(chart|flow)\b/;

export function rehypeStrayDirectives() {
  return (tree: Root) => {
    walk(tree, (node) => {
      if (node.tagName !== "p") return;
      const first = node.children[0];
      if (first?.type !== "text" || !STRAY.test(first.value.trimStart())) return;
      throw new Error(
        `"${textOf(node)}" was not turned into a chart or flow. A chart line goes right after its table, as {chart=bar ...}; a flow line right after its list.`,
      );
    });
  };
}
