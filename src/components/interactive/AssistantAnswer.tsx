import { Fragment, type ReactNode } from "react";

/**
 * Model output as plain React text. Paragraphs, "- " and "1. " lists and
 * **bold** are all it gets. Markdown links collapse to their label and bare URLs stay as
 * text: the only clickable links in the panel come from the sources frame.
 */
export function AssistantAnswer({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let para: string[] = [];
  let list: string[] = [];
  // The number a "1. " list starts from; 0 for a "- " list.
  let start = 0;

  const flushPara = () => {
    if (para.length) {
      blocks.push(<p key={blocks.length}>{inline(para.join(" "))}</p>);
      para = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      const items = list.map((item, i) => <li key={i}>{inline(item)}</li>);
      blocks.push(
        start ? (
          <ol key={blocks.length} start={start} className="list-decimal space-y-1 pl-5">
            {items}
          </ol>
        ) : (
          <ul key={blocks.length} className="list-disc space-y-1 pl-5">
            {items}
          </ul>
        ),
      );
      list = [];
    }
  };

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const bullet = /^(?:[-*]|(\d{1,2})[.)])\s+(.*)$/.exec(line);
    if (!line) {
      flushPara();
      flushList();
    } else if (bullet) {
      flushPara();
      const number = Number(bullet[1] ?? 0);
      if (list.length && !number !== !start) flushList();
      if (!list.length) start = number;
      list.push(bullet[2]);
    } else {
      flushList();
      para.push(line.replace(/^#{1,6}\s+/, ""));
    }
  }
  flushPara();
  flushList();

  return <div className="space-y-3">{blocks}</div>;
}

function inline(text: string): ReactNode {
  const plain = text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
  const parts = plain.split(/\*\*(.+?)\*\*/g);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-text">
        {part}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

/** The same answer as one line of plain text, for the screen reader note. */
export function plainAnswer(text: string) {
  return text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^\s*(?:[-*]|#{1,6})\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}
