/**
 * Article HTML for feed readers, which show every copy CSS would hide and
 * have no script to wire buttons: one copy of each margin note (the inline
 * one), no Copy buttons or heading # links, one drawing per chart and flow,
 * and each chart's data table set out rather than folded away. A link to a
 * place in the article (#note-1, #fig-2) has nowhere to go in a reader, so
 * it becomes its text: a note reference stays a plain superscript number.
 */
import { unified } from "unified";
import rehypeParse from "rehype-parse";
import rehypeStringify from "rehype-stringify";
import type { Element, Root, RootContent } from "hast";
import { hasClass } from "./rehype/hast";

const DROP = ["mnote-float", "code-copy", "hd-anchor", "chart-wide", "chart-narrow", "flow-stacked"];

function clean(parent: Root | Element) {
  parent.children = parent.children.flatMap((node): RootContent[] => {
    if (node.type !== "element") return [node];
    if (DROP.some((c) => hasClass(node, c))) return [];
    if (node.tagName === "summary" && hasClass(parent as Element, "chart-data")) return [];
    clean(node);
    const href = node.properties?.href;
    if (node.tagName === "a" && typeof href === "string" && href.startsWith("#")) return node.children as RootContent[];
    // The chart's table, no longer behind a "Data" toggle.
    if (node.tagName === "details" && hasClass(node, "chart-data")) return node.children as RootContent[];
    return [node];
  }) as typeof parent.children;
}

export function feedHtml(html: string): string {
  return String(
    unified()
      .use(rehypeParse, { fragment: true })
      .use(() => (tree: Root) => clean(tree))
      .use(rehypeStringify)
      .processSync(html),
  );
}
