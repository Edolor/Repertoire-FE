/**
 * Each code block becomes a figure with a header: a file icon and the
 * filename from the fence meta (```ts title="middleware.ts"), or the language
 * name, on the left; a Copy button on the right (wired up in ArticleBody, and
 * hidden until it is). A `lines` flag adds a line-number gutter. Raw HTML
 * <pre> blocks can name themselves with data-title.
 */
import type { Root } from "hast";
import { addClass, el, isEl, text, walk, type Element } from "./hast";
import { icon } from "./icons";

const LANGUAGES: Record<string, string> = {
  bash: "Shell",
  sh: "Shell",
  shell: "Shell",
  zsh: "Shell",
  ts: "TypeScript",
  tsx: "TypeScript",
  typescript: "TypeScript",
  js: "JavaScript",
  jsx: "JavaScript",
  javascript: "JavaScript",
  json: "JSON",
  python: "Python",
  py: "Python",
  text: "Text",
  txt: "Text",
  html: "HTML",
  css: "CSS",
  yaml: "YAML",
  yml: "YAML",
  sql: "SQL",
};

export function parseMeta(meta: string): { title?: string; lines: boolean } {
  const title = /title\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+))/.exec(meta);
  const rest = meta.replace(/title\s*=\s*(?:"[^"]*"|'[^']*'|\S+)/, " ");
  return { title: title ? title[1] ?? title[2] ?? title[3] : undefined, lines: /(^|\s)lines(\s|$)/.test(rest) };
}

function language(code: Element | undefined): string | undefined {
  const cls = code?.properties?.className;
  const list = Array.isArray(cls) ? cls.map(String) : [];
  return list.find((c) => c.startsWith("language-"))?.slice("language-".length);
}

function lineCount(code: Element): number {
  let s = "";
  walk(code, (n) => {
    n.children.forEach((c) => {
      if (c.type === "text") s += c.value;
    });
  });
  return s.replace(/\n$/, "").split("\n").length;
}

export function rehypeCodeFigures() {
  return (tree: Root) => {
    walk(tree, (node, ancestors) => {
      if (node.tagName !== "pre") return;
      const parent = ancestors[ancestors.length - 1];
      if (isEl(parent, "figure")) return "skip";
      const code = node.children.find((c): c is Element => isEl(c, "code"));
      const lang = language(code);
      const meta = parseMeta(String(code?.properties?.metastring ?? ""));
      if (code?.properties) delete code.properties.metastring;
      const rawTitle = typeof node.properties?.dataTitle === "string" ? node.properties.dataTitle : undefined;
      if (rawTitle) delete node.properties.dataTitle;
      const label = meta.title ?? rawTitle ?? (lang ? LANGUAGES[lang] ?? lang : "Text");
      const isFile = Boolean(meta.title && /\.[a-z0-9]+$/i.test(meta.title));

      addClass(node, "code-pre");
      if (meta.lines && code) {
        const count = lineCount(code);
        node.children.unshift(
          el("span", { className: ["code-gutter"], ariaHidden: "true" }, [
            text(Array.from({ length: count }, (_, k) => String(k + 1)).join("\n")),
          ]),
        );
        addClass(node, "has-lines");
      }

      const figure = el("figure", { className: ["code-figure"], ...(lang ? { dataLang: lang } : {}) }, [
        el("div", { className: ["code-head"] }, [
          el("span", { className: ["code-title"] }, [
            icon("file-code", 14),
            el("span", isFile ? { translate: "no" } : {}, [text(label)]),
          ]),
          el(
            "button",
            { type: "button", className: ["code-copy"], hidden: true, ariaLabel: `Copy ${label}` },
            [
              icon("copy", 14, "code-copy-idle"),
              icon("check", 14, "code-copy-done"),
              el("span", { className: ["code-copy-label"] }, [text("Copy")]),
            ],
          ),
        ]),
        node,
      ]);
      const i = parent.children.indexOf(node);
      parent.children[i] = figure;
      return "skip";
    });
  };
}
