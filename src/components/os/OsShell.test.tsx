import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";

const push = vi.fn();
const disable = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/" }));
vi.mock("@/context/ThemeContext/ThemeContext", () => ({ useTheme: () => ({ theme: "light", toggle: () => {} }) }));
vi.mock("@/context/ResumeContext/ResumeContext", () => ({ useResume: () => ({ open: () => {} }) }));
vi.mock("./OsModeContext", () => ({ useOsMode: () => ({ disable, active: true }) }));
vi.mock("#content", () => ({
  posts: [
    {
      slug: "a-post",
      title: "A post",
      date: "2026-12-01",
      tags: [],
      description: "About a post.",
      dek: "The opening paragraph, lifted out of the body.",
      draft: false,
      metadata: { readingTime: 3, wordCount: 600 },
      excerpt: "",
      permalink: "/writing/a-post",
      body:
        '<div class="hd hd-2"><h2 id="results">Results</h2><a class="hd-anchor" href="#results">#</a></div>' +
        '<p>Text<sup class="note-ref"><a href="#note-1" id="note-ref-1">1</a></sup>.</p>' +
        '<aside class="mnote mnote-inline" id="note-1">1 The note.</aside>' +
        '<p><a href="#100%">A stray percent</a></p>',
    },
  ],
  work: [],
}));

import { OsShell } from "./OsShell";

beforeEach(() => {
  localStorage.setItem("os-readme-seen", "1");
  history.replaceState(null, "", "/#writing");
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => {
  history.replaceState(null, "", "/");
  vi.clearAllMocks();
});

describe("OsShell reader window", () => {
  it("leaves a heading # or note link in the reader to the article, staying in desktop mode", () => {
    render(<OsShell />);
    fireEvent.click(screen.getByRole("link", { name: /A post/ }));
    const reader = screen.getByRole("dialog", { name: "A post" });
    for (const href of ["#results", "#note-1"]) {
      const link = within(reader).getAllByRole("link").find((a) => a.getAttribute("href") === href)!;
      fireEvent.click(link);
    }
    expect(disable).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it("lets a link whose hash is not valid percent-encoding through without throwing", () => {
    const errors: unknown[] = [];
    const onError = (e: ErrorEvent) => {
      errors.push(e.error);
      e.preventDefault();
    };
    window.addEventListener("error", onError);
    render(<OsShell />);
    fireEvent.click(screen.getByRole("link", { name: /A post/ }));
    const reader = screen.getByRole("dialog", { name: "A post" });
    fireEvent.click(within(reader).getByRole("link", { name: "A stray percent" }));
    window.removeEventListener("error", onError);
    expect(errors).toEqual([]);
  });

  it("marks the reader pane so the dark theme's image filters reach its figures", () => {
    render(<OsShell />);
    fireEvent.click(screen.getByRole("link", { name: /A post/ }));
    const reader = screen.getByRole("dialog", { name: "A post" });
    const body = reader.querySelector(".prose")!;
    expect(body.closest(".os-reader")).not.toBeNull();
  });

  it("shows a post's dek above its body, since the body no longer starts with it", () => {
    render(<OsShell />);
    fireEvent.click(screen.getByRole("link", { name: /A post/ }));
    const reader = screen.getByRole("dialog", { name: "A post" });
    expect(within(reader).getByText("The opening paragraph, lifted out of the body.")).toBeInTheDocument();
  });
});
