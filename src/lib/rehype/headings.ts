/**
 * Every H2 and H3 gets a stable id and a "#" link beside it that copies the
 * section's URL (the click is wired up in ArticleBody). The pair sits in a
 * wrapper, so the link never becomes part of the heading's name.
 */
import type { Root } from "hast";
import { el, isEl, slugify, text, textOf } from "./hast";

export function rehypeHeadings() {
  return (tree: Root) => {
    const used = new Set<string>();
    // Ids already in the body (references, figures) must not be reused.
    const collect = (n: Root | Root["children"][number]) => {
      if (n.type === "element" && typeof n.properties?.id === "string") used.add(n.properties.id);
      if ("children" in n) n.children.forEach((c) => collect(c as Root["children"][number]));
    };
    collect(tree);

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
