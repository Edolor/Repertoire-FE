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

  it("removes its listeners on cleanup", () => {
    const onZoom = vi.fn();
    const root = mount('<figure><img src="/a.webp" alt="A"></figure>');
    const cleanup = enhanceArticle(root, { onZoom });
    cleanup();
    root.querySelector("img")!.click();
    expect(onZoom).not.toHaveBeenCalled();
  });
});
