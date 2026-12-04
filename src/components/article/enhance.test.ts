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

  it("announces each copy result politely and names it on the button", async () => {
    const codeFig = codeFigure.replace('class="code-copy" hidden', 'class="code-copy" hidden aria-label="Copy a.ts"');
    const write = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText: write } });
    const root = mount(codeFig + '<div class="hd"><h2 id="results">Results</h2><a class="hd-anchor" href="#results">#</a></div>');
    root.querySelector("h2")!.scrollIntoView = () => {};
    enhanceArticle(root, { onZoom: () => {} });
    const status = () => root.querySelector('[role="status"][aria-live="polite"]');
    const btn = root.querySelector<HTMLButtonElement>(".code-copy")!;

    btn.click();
    await vi.waitFor(() => expect(status()).toHaveTextContent("Copied"));
    expect(btn).toHaveAccessibleName("Copied a.ts");

    root.querySelector(".hd-anchor")!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(status()).toHaveTextContent("Link copied"));

    write.mockRejectedValue(new Error("no"));
    document.execCommand = vi.fn(() => false);
    btn.click();
    await vi.waitFor(() => expect(status()).toHaveTextContent("Copy failed"));
    expect(btn).toHaveAccessibleName("Copy failed: a.ts");
    root.querySelector(".hd-anchor")!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(status()).toHaveTextContent("Could not copy the link"));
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
    expect(onZoom).toHaveBeenCalledWith({ src: expect.stringContaining("/a.webp"), alt: "A", tone: "shot" });
  });

  it("opens a figure image from the keyboard, named as a button", () => {
    const onZoom = vi.fn();
    const root = mount('<figure><img src="/a.webp" alt="The inbox"></figure><figure class="chart"><img src="/c.webp" alt="C"></figure>');
    enhanceArticle(root, { onZoom });
    const [img, chartImg] = root.querySelectorAll("img");
    expect(img).toHaveAttribute("tabindex", "0");
    expect(img).toHaveAttribute("role", "button");
    expect(img).toHaveAccessibleName("Enlarge image: The inbox");
    expect(chartImg).not.toHaveAttribute("tabindex");
    for (const key of ["Enter", " "]) {
      const ev = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
      img.dispatchEvent(ev);
      expect(ev.defaultPrevented).toBe(true);
    }
    img.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }));
    expect(onZoom).toHaveBeenCalledTimes(2);
    expect(onZoom).toHaveBeenCalledWith({ src: expect.stringContaining("/a.webp"), alt: "The inbox", tone: "shot" });
  });

  it("tells the zoom view whether it shows a screenshot or a white-ground diagram", () => {
    const onZoom = vi.fn();
    const root = mount(
      '<figure><img class="diagram" src="/d.svg" alt="D"></figure>' +
        '<figure><img src="/media/x/fig-2.webp" alt="F"></figure>' +
        '<figure><img src="/media/x/bench.webp" alt="B"></figure>',
    );
    enhanceArticle(root, { onZoom });
    root.querySelectorAll("img").forEach((img) => img.click());
    expect(onZoom.mock.calls.map(([z]) => z.tone)).toEqual(["diagram", "diagram", "diagram"]);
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

  it("gives focus back to the heading when the copy falls back to a hidden textarea", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    // As in a browser, the selected textarea holds focus while it copies.
    document.execCommand = vi.fn(() => {
      document.querySelector("textarea")!.focus();
      return true;
    });
    const root = mount('<div class="hd"><h2 id="results">Results</h2><a class="hd-anchor" href="#results">#</a></div>');
    const h2 = root.querySelector<HTMLElement>("h2")!;
    h2.scrollIntoView = () => {};
    enhanceArticle(root, { onZoom: () => {} });
    const a = root.querySelector<HTMLAnchorElement>(".hd-anchor")!;
    a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(document.execCommand).toHaveBeenCalledWith("copy"));
    await vi.waitFor(() => expect(a).toHaveClass("is-copied"));
    expect(h2).toHaveFocus();
    expect(document.querySelector("textarea")).toBeNull();
    history.replaceState(null, "", "/");
  });

  it("adds one history entry however often the same heading link is clicked", () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    history.replaceState(null, "", "/");
    const root = mount('<div class="hd"><h2 id="results">Results</h2><a class="hd-anchor" href="#results">#</a></div>');
    root.querySelector("h2")!.scrollIntoView = () => {};
    enhanceArticle(root, { onZoom: () => {} });
    const before = history.length;
    for (let i = 0; i < 5; i++) {
      root.querySelector(".hd-anchor")!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    }
    expect(history.length).toBe(before + 1);
    expect(location.hash).toBe("#results");
    history.replaceState(null, "", "/");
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

  it("leaves the host page's address alone when the article is shown away from its page", () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    history.replaceState(null, "", "/#writing");
    const root = mount(
      '<div class="hd"><h2 id="results">Results</h2><a class="hd-anchor" href="#results">#</a></div>' +
        '<p>See<sup><a href="#ref-2">2</a></sup>.</p><ol><li id="ref-2">The source.</li></ol>',
    );
    const [h2, ref] = ["h2", "ol li"].map((q) => root.querySelector<HTMLElement>(q)!);
    [h2, ref].forEach((el) => (el.scrollIntoView = vi.fn()));
    const push = vi.spyOn(history, "pushState");
    try {
      enhanceArticle(root, { onZoom: () => {}, permalink: "/writing/some-post" });
      root.querySelector(".hd-anchor")!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      root.querySelector('a[href="#ref-2"]')!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      expect(h2.scrollIntoView).toHaveBeenCalledOnce();
      expect(ref).toHaveFocus();
      expect(push).not.toHaveBeenCalled();
      expect(location.hash).toBe("#writing");
    } finally {
      history.replaceState(null, "", "/");
    }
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

  // What src/lib/rehype/margin-notes writes: a float copy beside the
  // reference (shown from 1280px) and an inline copy after the paragraph.
  const note =
    '<p>Text<sup class="note-ref"><a href="#note-1" id="note-ref-1">1</a></sup>' +
    '<span class="mnote mnote-float" role="note"><span class="mnote-num">1</span> The note.</span> more.</p>' +
    '<aside class="mnote mnote-inline" id="note-1" role="note"><span class="mnote-num">1</span> The note.</aside>';
  const shown = (el: Element, on: boolean) =>
    (el.getClientRects = () => (on ? [{}] : []) as unknown as DOMRectList);

  it("takes a note reference to the float copy when the inline one is hidden (1280px and up)", () => {
    const root = mount(note);
    const [float, inline] = [root.querySelector<HTMLElement>(".mnote-float")!, root.querySelector<HTMLElement>("#note-1")!];
    shown(inline, false);
    float.scrollIntoView = vi.fn();
    inline.scrollIntoView = vi.fn();
    enhanceArticle(root, { onZoom: () => {} });
    root.querySelector("sup a")!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(float.scrollIntoView).toHaveBeenCalledOnce();
    expect(inline.scrollIntoView).not.toHaveBeenCalled();
    expect(window.location.hash).toBe("#note-1");
    expect(float).toHaveFocus();
  });

  it("takes a note reference to the inline copy when that is the one shown", () => {
    const root = mount(note);
    const inline = root.querySelector<HTMLElement>("#note-1")!;
    shown(inline, true);
    inline.scrollIntoView = vi.fn();
    enhanceArticle(root, { onZoom: () => {} });
    root.querySelector("sup a")!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(inline.scrollIntoView).toHaveBeenCalledOnce();
    expect(inline).toHaveFocus();
  });

  it("brings a #note-N deep link to the float copy when the inline one is hidden", () => {
    history.replaceState(null, "", "#note-1");
    const root = mount(note);
    const float = root.querySelector<HTMLElement>(".mnote-float")!;
    shown(root.querySelector("#note-1")!, false);
    float.scrollIntoView = vi.fn();
    enhanceArticle(root, { onZoom: () => {} });
    expect(float.scrollIntoView).toHaveBeenCalledWith({ block: "start" });
    history.replaceState(null, "", "#");
  });

  // The desktop reader keeps the page it opened over mounted, only hidden,
  // so the same ids can sit earlier in the document than the article's own.
  // (Class lookups below: jsdom answers "#id" from the whole document.)
  const behind = (html: string) => {
    const page = document.createElement("div");
    page.hidden = true;
    page.innerHTML = html;
    document.body.prepend(page);
    return page;
  };

  it("finds a heading, reference or note inside the article, not a same-id copy before it", () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    const page = behind(`<h2 id="results">Results</h2><ol><li id="ref-2">x</li></ol>${note}`);
    page.querySelectorAll<HTMLElement>("*").forEach((el) => (el.scrollIntoView = vi.fn()));
    const root = mount(
      `<div class="hd"><h2 id="results">Results</h2><a class="hd-anchor" href="#results">#</a></div>` +
        `<p>See<sup><a href="#ref-2">2</a></sup>.</p><ol><li id="ref-2">The source.</li></ol>${note}`,
    );
    const [h2, ref, float] = ["h2", "ol li", ".mnote-float"].map((q) => root.querySelector<HTMLElement>(q)!);
    shown(root.querySelector(".mnote-inline")!, false);
    [h2, ref, float].forEach((el) => (el.scrollIntoView = vi.fn()));
    enhanceArticle(root, { onZoom: () => {} });
    const click = (q: string) =>
      root.querySelector(q)!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));

    click(".hd-anchor");
    expect(h2.scrollIntoView).toHaveBeenCalledOnce();
    expect(h2).toHaveFocus();
    expect(click('a[href="#ref-2"]')).toBe(false);
    expect(ref).toHaveFocus();
    expect(click('a[href="#note-1"]')).toBe(false);
    expect(float).toHaveFocus();
    page.querySelectorAll<HTMLElement>("*").forEach((el) => expect(el.scrollIntoView).not.toHaveBeenCalled());
  });

  it("brings a #note-N deep link to the article's own float copy, not one before it", () => {
    history.replaceState(null, "", "#note-1");
    const page = behind(note);
    const decoy = page.querySelector<HTMLElement>(".mnote-float")!;
    decoy.scrollIntoView = vi.fn();
    shown(page.querySelector(".mnote-inline")!, false);
    const root = mount(note);
    const float = root.querySelector<HTMLElement>(".mnote-float")!;
    shown(root.querySelector(".mnote-inline")!, false);
    float.scrollIntoView = vi.fn();
    enhanceArticle(root, { onZoom: () => {} });
    expect(float.scrollIntoView).toHaveBeenCalledWith({ block: "start" });
    expect(decoy.scrollIntoView).not.toHaveBeenCalled();
    history.replaceState(null, "", "#");
  });

  it("survives a hash that is not valid percent-encoding, and still cleans up", () => {
    // A hand-typed /writing/<slug>#100% would make decodeURIComponent throw.
    history.replaceState(null, "", "#100%");
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    const onZoom = vi.fn();
    const root = mount(
      '<figure><img src="/a.webp" alt="A"></figure>' +
        '<div class="hd"><h2 id="100%">Full</h2><a class="hd-anchor" href="#100%">#</a></div>' +
        '<p><a href="#100%">back up</a></p>',
    );
    const h2 = root.querySelector<HTMLElement>("h2")!;
    h2.scrollIntoView = vi.fn();
    try {
      let cleanup = () => {};
      expect(() => (cleanup = enhanceArticle(root, { onZoom }))).not.toThrow();
      root.querySelector(".hd-anchor")!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      expect(h2.scrollIntoView).toHaveBeenCalledOnce();
      expect(root.querySelector("p a")!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))).toBe(false);
      cleanup();
      root.querySelector("img")!.click();
      expect(onZoom).not.toHaveBeenCalled();
    } finally {
      history.replaceState(null, "", "#");
    }
  });

  it("moves a #id deep link to where an in-page jump lands, once the load scroll is done", () => {
    history.replaceState(null, "", "#results");
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const to = vi.fn();
    vi.stubGlobal("scrollTo", to);
    try {
      const root = mount('<div class="hd"><h2 id="results">Results</h2></div>');
      // The browser left it 8px short of the landing line (0 here: jsdom has no scroll padding).
      root.querySelector("h2")!.getBoundingClientRect = () => ({ top: -8 }) as DOMRect;
      const cleanup = enhanceArticle(root, { onZoom: () => {} });
      for (let i = 0; i < 10; i++) frames.splice(0).forEach((f) => f(0));
      expect(to).not.toHaveBeenCalled(); // still settling
      for (let i = 0; i < 15; i++) frames.splice(0).forEach((f) => f(0));
      expect(to).toHaveBeenCalledWith({ top: window.scrollY - 8, behavior: "instant" });
      cleanup();
    } finally {
      history.replaceState(null, "", "/");
    }
  });

  it("leaves the host page's scroll alone for a deep link when shown away from its page", () => {
    history.replaceState(null, "", "#results");
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
    const to = vi.fn();
    vi.stubGlobal("scrollTo", to);
    try {
      const root = mount('<div class="hd"><h2 id="results">Results</h2></div>');
      root.querySelector("h2")!.getBoundingClientRect = () => ({ top: 300 }) as DOMRect;
      enhanceArticle(root, { onZoom: () => {}, permalink: "/writing/x" });
      for (let i = 0; i < 40; i++) frames.splice(0).forEach((f) => f(0));
      expect(to).not.toHaveBeenCalled();
    } finally {
      history.replaceState(null, "", "/");
    }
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
