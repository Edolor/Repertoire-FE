/**
 * Images and figures. A paragraph holding only an image becomes a figure, and
 * the image's title ("![alt](src "Caption")") its caption. When a piece has
 * two or more captioned figures, or any chart, each gets a "Fig N" lead-in and
 * an id the rail's Figures list can link to.
 */
import type { Root } from "hast";
import { el, elementChildren, hasClass, isEl, text, textOf, type Element } from "./hast";

const isBlank = (n: { type: string; value?: string }) => n.type === "text" && !String(n.value).trim();

function imageParagraph(node: unknown): Element | null {
  if (!isEl(node, "p")) return null;
  const content = node.children.filter((c) => !isBlank(c));
  if (content.length !== 1 || !isEl(content[0], "img")) return null;
  return content[0];
}

/** A short name for the rail: the bold lead of a caption, or its first sentence. */
export function shortTitle(caption: Element): string {
  const lead = caption.children.find((c): c is Element => isEl(c, "b", "strong"));
  let t = lead ? textOf(lead) : textOf(caption).split(/(?<=[.!?])\s/)[0];
  t = t.replace(/`/g, "").replace(/[.:]\s*$/, "");
  return t.length > 64 ? `${t.slice(0, 61).replace(/\s+\S*$/, "")}…` : t;
}

/** Caption text with `code` spans, as image titles carry raw markdown. */
function captionChildren(title: string) {
  return title.split(/(`[^`]+`)/).filter(Boolean).map((part) =>
    /^`[^`]+`$/.test(part) ? el("code", {}, [text(part.slice(1, -1))]) : text(part),
  );
}

/** Backtick spans written into a raw HTML caption become `code`. */
function codeInCaption(caption: Element) {
  caption.children = caption.children.flatMap((c) =>
    c.type === "text" && /`[^`]+`/.test(c.value) ? captionChildren(c.value) : [c],
  );
  elementChildren(caption).forEach((c) => {
    if (c.tagName !== "code") codeInCaption(c);
  });
}

export function rehypeFigures() {
  return (tree: Root) => {
    tree.children.forEach((node) => {
      if (!isEl(node, "figure")) return;
      elementChildren(node)
        .filter((c) => c.tagName === "figcaption")
        .forEach(codeInCaption);
    });

    tree.children.forEach((node, i) => {
      const img = imageParagraph(node);
      if (!img) return;
      const title = typeof img.properties?.title === "string" ? img.properties.title : "";
      if (title) delete img.properties.title;
      tree.children[i] = el("figure", {}, [img, ...(title ? [el("figcaption", {}, captionChildren(title))] : [])]);
    });

    const numbered = tree.children.filter(
      (n): n is Element =>
        isEl(n, "figure") &&
        !hasClass(n, "table-figure") &&
        !hasClass(n, "code-figure") &&
        (hasClass(n, "chart") || elementChildren(n).some((c) => c.tagName === "figcaption")),
    );
    const anyChart = numbered.some((f) => hasClass(f, "chart"));
    if (numbered.length < 2 && !anyChart) return;

    numbered.forEach((fig, k) => {
      const label = `Fig ${k + 1}`;
      const caption = elementChildren(fig).find((c) => c.tagName === "figcaption")!;
      const chart = hasClass(fig, "chart");
      fig.properties = {
        ...fig.properties,
        id: `fig-${k + 1}`,
        dataFigure: chart ? "chart" : "figure",
        dataLabel: label,
        dataTitle: chart ? String(fig.properties?.dataTitle ?? "") : shortTitle(caption),
      };
      const slot = caption.children.find((c): c is Element => isEl(c, "span") && hasClass(c, "fig-num"));
      if (slot) {
        slot.children = [text(label)];
      } else {
        caption.children.unshift(el("span", { className: ["fig-num"] }, [text(label)]), text(" "));
      }
    });
  };
}
