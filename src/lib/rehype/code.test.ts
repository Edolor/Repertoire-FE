import { describe, it, expect } from "vitest";
import { parseMeta, rehypeCodeFigures, rehypeInlineCode } from "./code";
import { dom, run } from "./test-utils";

// rehype-parse drops unknown properties, so the fence meta is set the way
// velite sets it: as a metastring property on <code>.
import type { Root } from "hast";
const withMeta = (meta: string) => () => (tree: Root) => {
  const pre = tree.children.find((c) => c.type === "element" && c.tagName === "pre");
  const code = pre && pre.type === "element" ? pre.children[0] : null;
  if (code && code.type === "element") code.properties.metastring = meta;
};

describe("parseMeta", () => {
  it("reads a quoted title and the lines flag", () => {
    expect(parseMeta('title="middleware.ts" lines')).toEqual({ title: "middleware.ts", lines: true });
    expect(parseMeta("title=app.py")).toEqual({ title: "app.py", lines: false });
    expect(parseMeta('title="lines.ts"')).toEqual({ title: "lines.ts", lines: false });
    expect(parseMeta("outlines")).toEqual({ title: undefined, lines: false });
  });
});

describe("rehypeCodeFigures", () => {
  it("leaves a block that is already in a figure alone", () => {
    const out = dom(run("<figure><pre><code>x</code></pre></figure>", rehypeCodeFigures));
    expect(out.querySelectorAll("figure")).toHaveLength(1);
    expect(out.querySelector(".code-head")).toBeNull();
  });

  it("wraps a block in a figure with the filename and a hidden copy button", () => {
    const html = '<pre><code class="language-ts">const a = 1;\n</code></pre>';
    const out = dom(run(html, withMeta('title="middleware.ts"'), rehypeCodeFigures));
    const fig = out.querySelector("figure.code-figure")!;
    expect(fig.getAttribute("data-lang")).toBe("ts");
    expect(fig.querySelector(".code-title")!.textContent).toBe("middleware.ts");
    expect(fig.querySelector(".code-title svg.icon-file-code")).not.toBeNull();
    const btn = fig.querySelector("button.code-copy")!;
    expect(btn.hasAttribute("hidden")).toBe(true);
    expect(btn.querySelector(".code-copy-label")!.textContent).toBe("Copy");
    expect(fig.querySelector("pre code")!.hasAttribute("metastring")).toBe(false);
  });

  it("falls back to the language name, then to Text", () => {
    const ts = dom(run('<pre><code class="language-bash">ls</code></pre>', rehypeCodeFigures));
    expect(ts.querySelector(".code-title")!.textContent).toBe("Shell");
    const raw = dom(run("<pre><code>plain</code></pre>", rehypeCodeFigures));
    expect(raw.querySelector(".code-title")!.textContent).toBe("Text");
    const other = dom(run('<pre><code class="language-rust">fn main() {}</code></pre>', rehypeCodeFigures));
    expect(other.querySelector(".code-title")!.textContent).toBe("rust");
  });

  it("keeps a filename out of page translation, but not a plain title", () => {
    const html = "<pre><code>x</code></pre>";
    const file = dom(run(html, withMeta('title="middleware.ts"'), rehypeCodeFigures));
    expect(file.querySelector(".code-title span")!.getAttribute("translate")).toBe("no");
    const plain = dom(run(html, withMeta('title="First request"'), rehypeCodeFigures));
    expect(plain.querySelector(".code-title span")!.hasAttribute("translate")).toBe(false);
  });

  it("uses data-title on a raw <pre>", () => {
    const out = dom(run('<pre data-title="First request"><code>x</code></pre>', rehypeCodeFigures));
    expect(out.querySelector(".code-title")!.textContent).toBe("First request");
    expect(out.querySelector("pre")!.hasAttribute("data-title")).toBe(false);
  });

  it("adds a line-number gutter only with the lines flag", () => {
    const html = '<pre><code class="language-ts">a\nb\nc\n</code></pre>';
    const plain = dom(run(html, rehypeCodeFigures));
    expect(plain.querySelector(".code-gutter")).toBeNull();
    const lined = dom(run(html, withMeta("lines"), rehypeCodeFigures));
    expect(lined.querySelector(".code-gutter")!.textContent).toBe("1\n2\n3");
    expect(lined.querySelector(".code-gutter")!.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("rehypeInlineCode", () => {
  it("keeps short code with the punctuation that touches it", () => {
    const out = dom(run("<p>Run (<code>npm i</code>), then go.</p>", rehypeInlineCode));
    const span = out.querySelector("span.nowrap")!;
    expect(span.textContent).toBe("(npm i),");
    expect(span.querySelector("code")!.textContent).toBe("npm i");
    expect(out.querySelector("p")!.textContent).toBe("Run (npm i), then go.");
  });

  it("keeps an opening quote or bracket alone with the code", () => {
    const out = dom(run("<p>Say “<code>yes</code> now.</p>", rehypeInlineCode));
    expect(out.querySelector("span.nowrap")!.textContent).toBe("“yes");
    expect(out.querySelector("p")!.textContent).toBe("Say “yes now.");
  });

  it("leaves code with spaces around it, long code and code blocks alone", () => {
    const long = "a".repeat(30);
    const html = `<p>Use <code>x</code> here and <code>${long}</code>.</p><pre><code>y</code>.</pre>`;
    const out = dom(run(html, rehypeInlineCode));
    expect(out.querySelectorAll("span.nowrap")).toHaveLength(0);
  });
});
