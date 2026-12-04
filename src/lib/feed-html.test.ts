import { describe, it, expect, vi } from "vitest";
import { feedHtml } from "./feed-html";

const dom = (html: string) => {
  const t = document.createElement("template");
  t.innerHTML = html;
  return t.content;
};

// The shapes src/lib/rehype writes for each piece.
const body = [
  '<div class="hd hd-2"><h2 id="setup">Setup</h2><a class="hd-anchor" href="#setup" aria-label="Copy link to “Setup”"><span aria-hidden="true">#</span></a></div>',
  '<p>Text<sup class="note-ref"><a href="#note-1" id="note-ref-1">1</a></sup><span class="mnote mnote-float" role="note"><span class="mnote-num">1</span> The note.</span> goes on.</p>',
  '<aside class="mnote mnote-inline" id="note-1" role="note"><span class="mnote-num">1</span> The note.</aside>',
  '<figure class="code-figure"><div class="code-head"><span class="code-title">app.ts</span><button type="button" class="code-copy" hidden aria-label="Copy app.ts"><span class="code-copy-label">Copy</span></button></div><pre><code>const a = 1;</code></pre></figure>',
  '<figure class="chart"><div class="chart-art"><svg class="chart-svg chart-wide"><title>Cost</title></svg><svg class="chart-svg chart-body"><title>Cost</title></svg><svg class="chart-svg chart-narrow"><title>Cost</title></svg></div><figcaption>Cost</figcaption></figure>',
  '<details class="chart-data"><summary>Data</summary><div class="table-wrap"><table class="chart-source"><tr><td>A</td><td>3</td></tr></table></div></details>',
  '<figure class="flow"><div class="flow-art"><svg class="flow-svg flow-across"></svg><svg class="flow-svg flow-stacked"></svg></div></figure>',
].join("\n");

describe("feedHtml", () => {
  const out = dom(feedHtml(body));

  it("keeps one copy of each margin note, after its paragraph", () => {
    expect(out.querySelectorAll(".mnote")).toHaveLength(1);
    expect(out.querySelector("p")!.textContent).toBe("Text1 goes on.");
    expect(out.querySelector("aside#note-1")!.textContent).toBe("1 The note.");
  });

  it("drops the Copy buttons and heading # links, keeping the heading and code", () => {
    expect(out.querySelector(".code-copy, button")).toBeNull();
    expect(out.querySelector(".hd-anchor")).toBeNull();
    expect(out.querySelector("h2#setup")!.textContent).toBe("Setup");
    expect(out.querySelector("pre code")!.textContent).toBe("const a = 1;");
  });

  it("keeps one drawing per chart and flow, and the chart's table open", () => {
    expect(out.querySelectorAll(".chart-svg")).toHaveLength(1);
    expect(out.querySelector(".chart-body")).not.toBeNull();
    expect(out.querySelectorAll(".flow-svg")).toHaveLength(1);
    expect(out.querySelector("details, summary")).toBeNull();
    expect(out.querySelector("table.chart-source td")!.textContent).toBe("A");
  });

  it("turns links to places in the article into their text, which a reader cannot follow", () => {
    const html = feedHtml(
      '<p>See <a href="#fig-2">Fig. 2</a>, <a href="#table-1"><b>Table 1</b></a> and <a href="#setup">Setup</a>' +
        '<sup class="note-ref"><a href="#note-3" id="note-ref-3">3</a></sup>.</p>' +
        '<p><a href="/writing/other">Other post</a> and <a href="https://example.com/#x">a page</a>.</p>',
    );
    const doc = dom(html);
    expect(doc.querySelectorAll('a[href^="#"]')).toHaveLength(0);
    expect(doc.querySelector("p")!.textContent).toBe("See Fig. 2, Table 1 and Setup3.");
    expect(doc.querySelector("p b")!.textContent).toBe("Table 1");
    expect(doc.querySelector("sup.note-ref")!.innerHTML).toBe("3");
    expect([...doc.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual([
      "/writing/other",
      "https://example.com/#x",
    ]);
  });

  it("leaves other markup as written", () => {
    expect(feedHtml("<p>Plain <em>text</em>.</p>")).toBe("<p>Plain <em>text</em>.</p>");
  });
});

describe("feed.json", () => {
  it("serves every post's HTML cleaned for feed readers", async () => {
    const { GET } = await import("@/app/feed.json/route");
    const feed = await GET().json();
    expect(feed.items.length).toBeGreaterThan(0);
    for (const item of feed.items) {
      expect(item.content_html).not.toMatch(/mnote-float|code-copy|hd-anchor|<details|href="#/);
    }
  });

  it("keeps a post's own opening paragraph, which the page shows as its dek", async () => {
    const { GET } = await import("@/app/feed.json/route");
    const { posts } = await import("#content");
    const feed = await GET().json();
    const own = posts.filter((p) => !p.draft && p.dek !== p.description);
    expect(own.length).toBeGreaterThan(0);
    for (const p of own) {
      const item = feed.items.find((i: { url: string }) => i.url.endsWith(p.permalink));
      const text = item.content_html.replace(/<[^>]+>/g, "").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ");
      expect(text.trimStart().startsWith(p.dek.slice(0, 60)), p.slug).toBe(true);
    }
  });

  it("reads HTML cleaned at content build, with no HTML parser at request time", async () => {
    vi.resetModules();
    const refuse = () => {
      throw new Error("the feed route must not parse HTML when it runs");
    };
    vi.doMock("@/lib/feed-html", refuse);
    vi.doMock("unified", refuse);
    const { GET } = await import("@/app/feed.json/route");
    const feed = await GET().json();
    expect(feed.items.every((i: { content_html: string }) => i.content_html.length > 0)).toBe(true);
    vi.doUnmock("@/lib/feed-html");
    vi.doUnmock("unified");
  });
});
