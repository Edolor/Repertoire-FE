/**
 * Small hast helpers shared by the article rehype plugins. Build-time only:
 * velite.config.ts runs these while compiling markdown.
 */
import type { Element, ElementContent, Parent, Properties, Root, RootContent, Text } from "hast";
import { toString } from "hast-util-to-string";

export type { Element };

/** Loose attribute bag: hast's typed Properties has no room for data-* or SVG numbers. */
export type Props = Record<string, string | number | boolean | string[] | null | undefined>;

export function el(tagName: string, properties: Props = {}, children: ElementContent[] = []): Element {
  return { type: "element", tagName, properties: properties as Properties, children };
}

export const text = (value: string): Text => ({ type: "text", value });

export const isEl = (node: unknown, ...tags: string[]): node is Element =>
  Boolean(node) &&
  (node as Element).type === "element" &&
  (tags.length === 0 || tags.includes((node as Element).tagName));

/** Text content of a node, whitespace collapsed. */
export const textOf = (node: Root | RootContent) =>
  toString(node as Element).replace(/\s+/g, " ").trim();

// Phrasing tags whose text runs on into its neighbours; every other element
// (a table cell, a paragraph, a footnote mark) stands apart from them.
const RUN_ON = new Set(["a", "abbr", "b", "code", "em", "i", "kbd", "mark", "q", "s", "small", "span", "strong", "u"]);

/**
 * Text content with a space between cells, blocks and marks, so "46 of 55"
 * in one cell and "84.8%" in the next do not read as "46 of 5584.8%".
 */
export function spacedText(node: Root | RootContent): string {
  const walk = (n: Root | RootContent): string => {
    if (n.type === "text") return n.value;
    if (n.type !== "element" && n.type !== "root") return "";
    const inner = n.children.map((c) => walk(c as RootContent)).join("");
    return n.type === "element" && !RUN_ON.has(n.tagName) ? ` ${inner} ` : inner;
  };
  return walk(node).replace(/\s+/g, " ").trim();
}

export function classes(node: Element): string[] {
  const c: unknown = node.properties?.className;
  if (Array.isArray(c)) return c.map(String);
  if (typeof c === "string") return c.split(/\s+/).filter(Boolean);
  return [];
}

export function addClass(node: Element, ...names: string[]) {
  const now = classes(node);
  node.properties = { ...node.properties, className: [...now, ...names.filter((n) => !now.includes(n))] };
}

export const hasClass = (node: Element, name: string) => classes(node).includes(name);

/** Element children of a parent, skipping whitespace-only text. */
export const elementChildren = (parent: Parent) =>
  parent.children.filter((c): c is Element => c.type === "element");

/** A whitespace-only text node. */
export const isBlank = (n: RootContent) => n.type === "text" && !n.value.trim();

/** The next sibling that is not whitespace, with its index. */
export function nextSibling(parent: Parent, index: number): { node: RootContent; index: number } | null {
  for (let i = index + 1; i < parent.children.length; i++) {
    const n = parent.children[i] as RootContent;
    if (isBlank(n)) continue;
    return { node: n, index: i };
  }
  return null;
}

/** A paragraph whose only content is the given text pattern. */
export function paragraphText(node: RootContent | undefined): string | null {
  if (!isEl(node, "p")) return null;
  if (node.children.some((c) => c.type === "element" && !["code", "a", "b", "strong", "em", "i", "sup", "mark"].includes(c.tagName))) {
    return null;
  }
  return textOf(node);
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 72)
    .replace(/-$/, "");

type AnyNode = Root | RootContent;

/**
 * Depth-first walk over elements with their ancestors (root first). Return
 * "skip" to leave a node's children alone.
 */
export function walk(
  node: AnyNode,
  fn: (node: Element, ancestors: (Root | Element)[]) => void | "skip",
  ancestors: (Root | Element)[] = [],
) {
  if (node.type === "element") {
    if (fn(node, ancestors) === "skip") return;
  }
  if (node.type === "root" || node.type === "element") {
    const next = [...ancestors, node];
    // Copy: callbacks may splice siblings in.
    [...node.children].forEach((c) => walk(c as RootContent, fn, next));
  }
}
