import { afterEach, describe, expect, it, vi } from "vitest";
import { enhanceArticle } from "./enhance";

function mount(html: string) {
  const root = document.createElement("div");
  root.innerHTML = `<div class="prose">${html}</div>`;
  document.body.appendChild(root);
  return root;
}

const codeFigure =
  '<figure class="code-figure"><div class="code-head"><span class="code-title">a.ts</span>' +
  '<button type="button" class="code-copy" hidden><span class="code-copy-label">Copy</span></button></div>' +
  '<pre><code>const a = 1;</code></pre></figure>';

afterEach(() => {
  document.body.innerHTML = "";
  // jsdom has no execCommand; a test that adds one takes it away again.
  delete (document as Partial<Document>).execCommand;
  vi.useRealTimers();
});

describe("enhanceArticle", () => {
  it("shows each code block's Copy button and copies the code", async () => {
    vi.useFakeTimers();
    const write = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText: write } });
    const root = mount(codeFigure);
    root.querySelector("code")!.innerText = "const a = 1;";
    enhanceArticle(root, { onZoom: () => {} });

    const btn = root.querySelector<HTMLButtonElement>(".code-copy")!;
    expect(btn.hidden).toBe(false);
    btn.click();
    await vi.waitFor(() => expect(btn.textContent).toBe("Copied"));
    expect(write).toHaveBeenCalledWith("const a = 1;");
    expect(btn).toHaveClass("is-copied");
    vi.advanceTimersByTime(1800);
    expect(btn.textContent).toBe("Copy");
  });

  it("says so when the copy fails", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("no")) } });
    document.execCommand = vi.fn(() => false);
    const root = mount(codeFigure);
    enhanceArticle(root, { onZoom: () => {} });
    const btn = root.querySelector<HTMLButtonElement>(".code-copy")!;
    btn.click();
    await vi.waitFor(() => expect(btn.textContent).toBe("Failed"));
    expect(btn).toHaveClass("is-error");
  });

  it("opens figure images in the zoom view, but not chart art", () => {
    const onZoom = vi.fn();
    const root = mount(
      '<figure><img src="/a.webp" alt="A"></figure><figure class="chart"><img src="/c.webp" alt="C"></figure>',
    );
    enhanceArticle(root, { onZoom });
    const [img, chartImg] = root.querySelectorAll("img");
    expect(img).toHaveClass("zoomable");
    expect(chartImg).not.toHaveClass("zoomable");
    img.click();
    expect(onZoom).toHaveBeenCalledWith({ src: expect.stringContaining("/a.webp"), alt: "A" });
  });

  it("copies a heading's link and goes to the section on a plain click", async () => {
    vi.useFakeTimers();
    const write = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText: write } });
    const root = mount('<div class="hd"><h2 id="results">Results</h2><a class="hd-anchor" href="#results">#</a></div>');
    const into = vi.fn();
    root.querySelector("h2")!.scrollIntoView = into;
    enhanceArticle(root, { onZoom: () => {} });
    const a = root.querySelector<HTMLAnchorElement>(".hd-anchor")!;

    expect(a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))).toBe(false);
    expect(write).toHaveBeenCalledWith(`${location.origin}${location.pathname}#results`);
    expect(into).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(a).toHaveClass("is-copied"));
    vi.advanceTimersByTime(1800);
    expect(a).not.toHaveClass("is-copied");
  });

  it("copies the article's own link when it is shown away from its page", async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText: write } });
    // The desktop reader window shows a post while the address bar says "/".
    const root = mount('<div class="hd"><h2 id="results">Results</h2><a class="hd-anchor" href="#results">#</a></div>');
    root.querySelector("h2")!.scrollIntoView = () => {};
    enhanceArticle(root, { onZoom: () => {}, permalink: "/writing/some-post" });
    root.querySelector(".hd-anchor")!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(write).toHaveBeenCalledWith(`${location.origin}/writing/some-post#results`);
  });

  it("leaves a modified click on a heading link to the browser", () => {
    const write = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText: write } });
    const root = mount('<h2 id="results">Results</h2><a class="hd-anchor" href="#results">#</a>');
    enhanceArticle(root, { onZoom: () => {} });
    const a = root.querySelector(".hd-anchor")!;
    expect(a.dispatchEvent(new MouseEvent("click", { cancelable: true, metaKey: true }))).toBe(true);
    expect(write).not.toHaveBeenCalled();
  });

  it("sends an in-text link to a reference the same way as a rail jump", () => {
    const root = mount('<p>Shown before<sup><a href="#ref-2">2</a></sup>.</p><ol><li id="ref-2">The source.</li></ol>');
    const ref = root.querySelector<HTMLElement>("#ref-2")!;
    const into = vi.fn();
    ref.scrollIntoView = into;
    enhanceArticle(root, { onZoom: () => {} });
    const a = root.querySelector("sup a")!;
    // Handled here, so the page-wide smooth-scroll handler (offset -72) leaves it.
    expect(a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))).toBe(false);
    expect(into).toHaveBeenCalledWith(expect.objectContaining({ block: "start" }));
    expect(window.location.hash).toBe("#ref-2");
    expect(ref).toHaveFocus();
  });

  it("leaves a link to something outside the article to the browser", () => {
    const root = mount('<p><a href="#contact">Contact</a></p>');
    enhanceArticle(root, { onZoom: () => {} });
    expect(root.querySelector("a")!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))).toBe(true);
  });

  it("fades a wide table at the edge it can still scroll to", () => {
    const root = mount('<div class="table-wrap"><table></table></div>');
    const wrap = root.querySelector<HTMLElement>(".table-wrap")!;
    Object.defineProperties(wrap, {
      scrollWidth: { configurable: true, value: 900 },
      clientWidth: { configurable: true, value: 400 },
    });
    enhanceArticle(root, { onZoom: () => {} });
    expect(wrap).toHaveClass("can-scroll-right");
    wrap.scrollLeft = 500;
    wrap.dispatchEvent(new Event("scroll"));
    expect(wrap).not.toHaveClass("can-scroll-right");
  });

  it("removes its listeners on cleanup", () => {
    const onZoom = vi.fn();
    const root = mount('<figure><img src="/a.webp" alt="A"></figure>');
    const cleanup = enhanceArticle(root, { onZoom });
    cleanup();
    root.querySelector("img")!.click();
    expect(onZoom).not.toHaveBeenCalled();
  });
});
