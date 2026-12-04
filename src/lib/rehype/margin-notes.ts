/**
 * Markdown footnotes ([^1]) become margin notes. Each note is written twice,
 * and CSS shows one: a float inside the paragraph that sits in the notes
 * track beside its reference (1280px and up), and an aside after the
 * paragraph for narrower screens. The hidden copy is display:none, so a
 * screen reader meets the note once. The footnotes section is removed.
 */
import type { ElementContent, Root, RootContent } from "hast";
import { el, isBlank, isEl, text, textOf, walk, type Element } from "./hast";

export const MAX_NOTE_WORDS = 40;

/** Inline content of a footnote item: paragraphs joined, back-links dropped. */
function noteContent(li: Element): ElementContent[] {
  const out: ElementContent[] = [];
  const strip = (nodes: ElementContent[]): ElementContent[] =>
    nodes
      .filter((n) => !(isEl(n, "a") && "dataFootnoteBackref" in (n.properties ?? {})))
      .map((n) => (isEl(n) ? { ...n, children: strip(n.children) } : n));
  li.children.forEach((c) => {
    if (isEl(c, "p")) {
      if (out.length) out.push(text(" "));
      out.push(...strip(c.children));
    } else if (!isBlank(c)) {
      out.push(...strip([c as ElementContent]));
    }
  });
  // Trailing space left by the removed back-link.
  const last = out[out.length - 1];
  if (last?.type === "text") last.value = last.value.replace(/\s+$/, "");
  return out;
}

/** The nearest block a reference may not sit in, and that block's label. */
function placeOf(ancestors: (Root | Element)[]): [string, Element] | null {
  for (const a of [...ancestors].reverse()) {
    if (a.type !== "element") continue;
    if (/^h[1-6]$/.test(a.tagName)) return ["a heading", a];
    if (a.tagName === "td" || a.tagName === "th") return ["a table cell", a];
    if (a.tagName === "blockquote") return ["a quote", a];
    if (a.tagName === "aside") {
      const body = a.children.find((c): c is Element => isEl(c) && String(c.properties?.className ?? "").includes("callout-body"));
      return ["a callout", body ?? a];
    }
  }
  return null;
}

/** Text of a block without its reference numbers, to name it in an error. */
function plain(node: ElementContent): string {
  if (node.type === "text") return node.value;
  if (node.type !== "element" || node.tagName === "sup") return "";
  return node.children.map(plain).join("");
}

export function rehypeMarginNotes() {
  return (tree: Root) => {
    const sectionIndex = tree.children.findIndex(
      (n) => isEl(n, "section") && "dataFootnotes" in (n.properties ?? {}),
    );
    if (sectionIndex < 0) return;
    const section = tree.children[sectionIndex] as Element;
    const notes = new Map<string, Element>();
    walk(section, (n) => {
      if (n.tagName === "li" && typeof n.properties?.id === "string") notes.set(n.properties.id, n);
    });
    tree.children.splice(sectionIndex, 1);

    // Refs grouped by the top-level block that holds them.
    const pending: { block: Element; num: string; content: ElementContent[] }[] = [];
    const cited = new Set<string>();
    walk(tree, (node, ancestors) => {
      if (!(node.tagName === "a" && "dataFootnoteRef" in (node.properties ?? {}))) return;
      const target = String(node.properties?.href ?? "").replace(/^#/, "");
      const li = notes.get(target);
      const num = textOf(node);
      // Leaving either case alone would ship a link to the removed list.
      if (!li) throw new Error(`Footnote reference ${num} has no note.`);
      // A second citation would write the note's ids twice.
      if (cited.has(target)) throw new Error(`Footnote ${num} is cited more than once; cite each note once.`);
      cited.add(target);
      const content = noteContent(li);
      const words = textOf(el("span", {}, content)).split(/\s+/).filter(Boolean).length;
      if (words > MAX_NOTE_WORDS) {
        throw new Error(`Margin note ${num} has ${words} words; the limit is ${MAX_NOTE_WORDS}.`);
      }
      const sup = ancestors[ancestors.length - 1] as Element;
      const block = ancestors[1] as Element | undefined;
      if (!isEl(sup, "sup") || !block || ancestors[0] !== tree) {
        throw new Error(
          `Footnote reference ${num} cannot be placed: put it inside running text (a paragraph or a list item).`,
        );
      }
      // A float copy inside a heading ends up in its id and title, one in a
      // table pushes the caption off the table, and one in a quote is placed
      // against the quote rather than the measure.
      const place = placeOf(ancestors);
      if (place) {
        const where = plain(place[1]).replace(/\s+/g, " ").trim().slice(0, 40);
        throw new Error(
          `Footnote reference ${num} is in ${place[0]} ("${where}"). Cite notes only from a paragraph or a list item.`,
        );
      }

      // The reference no longer jumps to a list at the end: it points at the note.
      node.properties = { ...node.properties, href: `#note-${num}`, id: `note-ref-${num}` };
      delete node.properties.dataFootnoteRef;
      delete node.properties.ariaDescribedBy;
      sup.properties = { ...sup.properties, className: ["note-ref"] };

      // Float copy, right after the reference.
      const parent = ancestors[ancestors.length - 2] as Element;
      const at = parent.children.indexOf(sup);
      parent.children.splice(
        at + 1,
        0,
        el("span", { className: ["mnote", "mnote-float"], role: "note" }, [
          el("span", { className: ["mnote-num"] }, [text(num)]),
          text(" "),
          ...structuredClone(content),
        ]),
      );
      pending.push({ block, num, content });
    });

    // Inline copies, after their block, in reference order.
    for (const { block, num, content } of pending.reverse()) {
      const at = tree.children.indexOf(block as RootContent);
      tree.children.splice(
        at + 1,
        0,
        el("aside", { className: ["mnote", "mnote-inline"], id: `note-${num}`, role: "note" }, [
          el("span", { className: ["mnote-num"] }, [text(num)]),
          text(" "),
          ...content,
        ]),
      );
    }
  };
}
