import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { WorkShowcase } from "@/components/work/WorkShowcase";
import { WorkGrid, type WorkCardItem } from "@/components/work/WorkGrid";

const item = (n: number): WorkCardItem => ({
  slug: `piece-${n}`,
  permalink: `/work/piece-${n}`,
  client: "Personal project",
  locked: false,
  title: `Piece ${n}`,
  summary: `Summary ${n}`,
  outcome: `Outcome ${n}`,
  tags: ["mcp"],
  cover: { src: `/media/${n}.mp4`, poster: `/media/${n}.webp`, alt: `Clip ${n}`, fit: "cover" },
});
const items = [1, 2, 3, 4].map(item);

function stubReducedMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: reduce && q === "(prefers-reduced-motion: reduce)",
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

afterEach(() => vi.unstubAllGlobals());

describe("WorkShowcase", () => {
  it("links each card to its write-up", () => {
    render(<WorkShowcase items={items} />);
    expect(screen.getAllByRole("link").map((l) => l.getAttribute("href"))).toEqual(
      items.map((w) => w.permalink),
    );
  });

  // jsdom has no layout, so this pins the class that does the work: Safari
  // sizes a column without it to the covers' own width, wider than a phone.
  it.each([
    ["home", <WorkShowcase key="home" items={items} />],
    ["work index", <WorkGrid key="work" items={items} />],
    ["work index, large", <WorkGrid key="large" items={items} large />],
  ])("caps the phone column at the screen: %s", (_, grid) => {
    const { container } = render(grid);
    expect(container.firstElementChild).toHaveClass("grid", "grid-cols-1");
  });

  it("shows the poster alone under reduced motion, with no player over the card", () => {
    stubReducedMotion(true);
    const { container } = render(<WorkShowcase items={items} />);
    const clips = [...container.querySelectorAll("video")];
    expect(clips).toHaveLength(4);
    for (const [i, clip] of clips.entries()) {
      expect(clip).not.toHaveAttribute("controls");
      expect(clip).toHaveAttribute("poster", `/media/${i + 1}.webp`);
    }
  });
});
