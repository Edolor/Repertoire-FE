/**
 * Article tables: a paragraph right after a table that starts with "Table:"
 * becomes its caption, numbered "Table N". Right-aligned GFM columns are
 * marked numeric (mono, tabular). Tables of five or more columns break out
 * to the wide measure. A charted table keeps its caption unnumbered, inside
 * the "Data" disclosure.
 */
import type { Root } from "hast";
import { addClass, el, elementChildren, isEl, nextSibling, paragraphText, text, walk, type Element } from "./hast";
import { shortTitle } from "./figures";

const CAPTION = /^Table:\s*/;
export const WIDE_COLUMNS = 5;

function markNumeric(table: Element) {
  walk(table, (node) => {
    if ((node.tagName === "td" || node.tagName === "th") && node.properties?.align === "right") {
      addClass(node, "num");
    }
  });
}

function columnCount(table: Element): number {
  let max = 0;
  walk(table, (node) => {
    if (node.tagName === "tr") max = Math.max(max, elementChildren(node).length);
  });
  return max;
}

/** Strips "Table:" from the caption paragraph, keeping inline markup. */
function captionContent(p: Element) {
  const children = [...p.children];
  const first = children[0];
  if (first?.type === "text") {
    children[0] = { ...first, value: first.value.replace(CAPTION, "") };
  }
  return children;
}

export function rehypeTables() {
  return (tree: Root) => {
    let n = 0;
    for (let i = 0; i < tree.children.length; i++) {
      const node = tree.children[i];
      const charted = isEl(node, "details") && (node.properties?.className as string[] | undefined)?.includes("chart-data");
      if (!isEl(node, "table") && !charted) continue;
      const table = charted ? elementChildren(node as Element).find((c) => c.tagName === "table")! : (node as Element);
      markNumeric(table);

      const next = nextSibling(tree, i);
      const line = next ? paragraphText(next.node) : null;
      const hasCaption = Boolean(next && line && CAPTION.test(line));
      const caption = hasCaption ? captionContent(next!.node as Element) : null;

      if (charted) {
        if (caption) {
          (node as Element).children.push(el("p", { className: ["chart-data-caption"] }, caption));
          tree.children.splice(next!.index, 1);
        }
        continue;
      }

      const wide = columnCount(table) >= WIDE_COLUMNS;
      const props: Record<string, string | string[]> = {
        className: ["table-figure", ...(wide ? ["fig-wide"] : [])],
      };
      const children = [table];
      if (caption) {
        n += 1;
        props.id = `table-${n}`;
        props.dataFigure = "table";
        props.dataLabel = `Table ${n}`;
        props.dataTitle = shortTitle(el("figcaption", {}, caption));
        children.push(
          el("figcaption", {}, [el("span", { className: ["fig-num"] }, [text(`Table ${n}`)]), text(" "), ...caption]),
        );
        tree.children.splice(next!.index, 1);
      }
      tree.children[i] = el("figure", props, children);
    }
  };
}
