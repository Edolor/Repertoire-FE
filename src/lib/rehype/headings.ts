/**
 * Every H2 and H3 gets a stable id and a "#" link beside it that copies the
 * section's URL (the click is wired up in enhanceArticle). The pair sits in a
 * wrapper, so the link never becomes part of the heading's name.
 */
import type { Root } from "hast";
import { el, isEl, slugify, text, textOf, walk } from "./hast";

/**
 * Ids the page around an article already uses: the skip-link target, the
 * case-study Screens heading, the rail's figure list, the theme icon's mask,
 * and the hashes that open a window in the desktop (OS) mode.
 */
export const RESERVED_IDS = [
  "main",
  "gallery",
  "rail-figures",
  "theme-moon",
  "about",
  "selected-work",
  "writing",
  "research",
  "agent-demo",
  "contact",
];

export function rehypeHeadings() {
  return (tree: Root) => {
    const used = new Set<string>(RESERVED_IDS);
    // Ids already in the body (references, figures) must not be reused.
    walk(tree, (n) => {
      if (typeof n.properties?.id === "string") used.add(n.properties.id);
    });

    tree.children.forEach((node, i) => {
      if (!isEl(node, "h2", "h3")) return;
      const title = textOf(node);
      let id = typeof node.properties?.id === "string" ? node.properties.id : "";
      if (!id) {
        const base = slugify(title) || "section";
        id = base;
        for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
        used.add(id);
        node.properties = { ...node.properties, id };
      }
      const level = node.tagName === "h2" ? 2 : 3;
      const wrap = el("div", { className: ["hd", level === 2 ? "hd-2" : "hd-3"] }, [
        node,
        el(
          "a",
          {
            className: ["hd-anchor"],
            href: `#${id}`,
            ariaLabel: `Copy link to “${title}”`,
          },
          [el("span", { ariaHidden: "true" }, [text("#")])],
        ),
      ]);
      tree.children[i] = wrap;
    });
  };
}
