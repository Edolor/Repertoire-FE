import { unified, type Pluggable } from "unified";
import rehypeParse from "rehype-parse";
import rehypeStringify from "rehype-stringify";

/** Runs plugins over an HTML fragment and returns the HTML. Tests only. */
export function run(html: string, ...plugins: Pluggable[]): string {
  return String(
    unified()
      .use(rehypeParse, { fragment: true })
      .use(plugins)
      .use(rehypeStringify)
      .processSync(html),
  );
}

/** Parses HTML into a DOM fragment for querying. */
export function dom(html: string): DocumentFragment {
  const t = document.createElement("template");
  t.innerHTML = html;
  return t.content;
}
