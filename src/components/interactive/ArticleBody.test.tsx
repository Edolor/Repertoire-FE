import { afterEach, describe, expect, it, vi } from "vitest";

// The app router renders with Next's own React 19 build, which sets
// innerHTML again whenever dangerouslySetInnerHTML gets a new object. Run
// this component on that build, not the React 18 the other tests use.
vi.mock("react", async () => await vi.importActual("next/dist/compiled/react"));
vi.mock("react/jsx-runtime", async () => await vi.importActual("next/dist/compiled/react/jsx-runtime"));
vi.mock("react/jsx-dev-runtime", async () => await vi.importActual("next/dist/compiled/react/jsx-dev-runtime"));

import * as React from "react";
// @ts-expect-error Next's compiled React DOM ships no type declarations.
import { createRoot } from "next/dist/compiled/react-dom/client";
import { ArticleBody } from "./ArticleBody";

const html =
  '<figure><img src="/a.webp" alt="A diagram"></figure>' +
  '<figure class="code-figure"><div class="code-head"><button type="button" class="code-copy" hidden aria-label="Copy a.ts">' +
  '<span class="code-copy-label">Copy</span></button></div><pre><code>const a = 1;</code></pre></figure>';

const act = (React as unknown as { act: (fn: () => void) => void }).act;
let host: HTMLDivElement;
let root: { render: (el: unknown) => void; unmount: () => void };

function mount() {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root.render(<ArticleBody html={html} />));
  return host.querySelector<HTMLElement>(".prose")!;
}

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("ArticleBody", () => {
  it("keeps the enhanced article when the zoom view opens and closes", () => {
    const body = mount();
    const first = body.querySelector("img")!;
    for (let round = 0; round < 3; round++) {
      const img = body.querySelector<HTMLImageElement>("img")!;
      expect(img, `round ${round}`).toBe(first);
      expect(img).toHaveClass("zoomable");
      expect(body.querySelector(".code-copy")).not.toHaveAttribute("hidden");
      act(() => img.click());
      expect(document.querySelector('[role="dialog"]')).not.toBeNull();
      act(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
      expect(document.querySelector('[role="dialog"]')).toBeNull();
    }
  });
});
