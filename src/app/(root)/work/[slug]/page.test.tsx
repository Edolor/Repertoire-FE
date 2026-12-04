import { describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  notFound: () => {},
  usePathname: () => "/work/demo",
  useRouter: () => ({ push: () => {} }),
}));

const { work } = vi.hoisted(() => {
  const body = ["One", "Two", "Three"].map((t) => `<h2 id="${t.toLowerCase()}">${t}</h2><p>Text.</p>`).join("");
  const piece = (slug: string, gallery: { src: string; alt: string }[]) => ({
    slug,
    title: `Piece ${slug}`,
    kind: "product",
    client: "Own",
    year: 2026,
    summary: "A piece.",
    outcome: "It worked.",
    tags: [],
    draft: false,
    stack: [],
    featured: false,
    gallery,
    inline: {},
    links: {},
    body,
    permalink: `/work/${slug}`,
  });
  return {
    work: [piece("demo", [{ src: "/media/work/demo/a.webp", alt: "Screen A" }]), piece("plain", [])],
  };
});
vi.mock("#content", () => ({ posts: [], work }));

import WorkPage from "./page";

const page = async (slug: string) => render(await WorkPage({ params: Promise.resolve({ slug }) })).container;
const rows = (list: Element) =>
  [...list.querySelectorAll("a.rail-row")].map((a) => `${a.querySelector(".rail-num")!.textContent} ${a.querySelector(".rail-title")!.textContent}`);

describe("case study gallery in the index", () => {
  it("lists the gallery last in the rail and the chapter bar, numbered like the sections", async () => {
    const c = await page("demo");
    const expected = ["01 One", "02 Two", "03 Three", "04 Screens"];
    expect(rows(c.querySelector(".rail-list")!)).toEqual(expected);
    expect(rows(c.querySelector(".chapter-sheet")!)).toEqual(expected);
    expect(c.querySelector('.rail-list a[href="#gallery"]')).not.toBeNull();
  });

  it("leaves the index alone on a piece with no gallery", async () => {
    const c = await page("plain");
    expect(rows(c.querySelector(".rail-list")!)).toEqual(["01 One", "02 Two", "03 Three"]);
  });

  it("gives the gallery heading a # link that copies its address like the others", async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText: write } });
    Element.prototype.scrollIntoView = () => {};
    const c = await page("demo");
    const anchor = c.querySelector<HTMLAnchorElement>("#gallery + a.hd-anchor")!;
    expect(anchor).toHaveAttribute("href", "#gallery");
    expect(anchor).toHaveAccessibleName("Copy link to “Screens”");
    // Handled by the article's enhancer: no native jump, the link is copied.
    expect(anchor.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))).toBe(false);
    expect(write).toHaveBeenCalledWith(`${location.origin}${location.pathname}#gallery`);
    history.replaceState(null, "", "/");
  });

  it("marks the gallery as the section being read once its heading passes the line", async () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 10_000 });
    const c = await page("demo");
    const tops: Record<string, number> = { one: -900, two: -600, three: -300, gallery: 40 };
    c.querySelectorAll<HTMLElement>("h2[id]").forEach((h) => {
      h.getBoundingClientRect = () => ({ top: tops[h.id] }) as DOMRect;
    });
    act(() => {
      window.dispatchEvent(new Event("scroll"));
      frames.splice(0).forEach((f) => f(0));
    });
    expect(c.querySelector('.rail-list [aria-current="location"]')).toHaveAttribute("href", "#gallery");
  });
});
