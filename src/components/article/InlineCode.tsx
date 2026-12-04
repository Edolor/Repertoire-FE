import { Fragment } from "react";

/**
 * Caption text from frontmatter with its `code` spans set as code, so a
 * caption never shows raw backticks.
 */
export function InlineCode({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        /^`[^`]+`$/.test(p) ? (
          <code key={i} className="inline-code">
            {p.slice(1, -1)}
          </code>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

/** The same text with the backticks dropped, for labels and attributes. */
export const plainCaption = (text: string) => text.replace(/`/g, "");
