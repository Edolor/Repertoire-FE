import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";

vi.mock("next/navigation", () => ({ notFound: () => {}, usePathname: () => "/writing/fresh" }));

const { posts } = vi.hoisted(() => {
  const body = ["One", "Two", "Three"].map((t) => `<h2 id="${t.toLowerCase()}">${t}</h2><p>Text.</p>`).join("");
  const post = (slug: string, updated?: string) => ({
    slug,
    title: `Post ${slug}`,
    date: "2026-10-01",
    ...(updated ? { updated } : {}),
    tags: [],
    description: "A post.",
    draft: false,
    metadata: { readingTime: 3, wordCount: 600 },
    excerpt: "",
    permalink: `/writing/${slug}`,
    body,
  });
  return { posts: [post("fresh"), post("revised", "2026-11-20")] };
});
vi.mock("#content", () => ({ posts, work: [] }));

import PostPage from "./page";
import { formatDate } from "@/lib/content";

const page = async (slug: string) => render(await PostPage({ params: Promise.resolve({ slug }) })).container;
const bylineLabels = (c: HTMLElement) => [...c.querySelectorAll(".byline dt")].map((d) => d.textContent);

describe("post page dates", () => {
  it("does not call the publish date an update when the post was never updated", async () => {
    const c = await page("fresh");
    expect(bylineLabels(c)).toEqual(["Published", "Read"]);
    expect(c.querySelector(".rail-date")).toHaveTextContent(`Published ${formatDate("2026-10-01")}`);
  });

  it("shows Updated in the byline and the rail when the post has an update date", async () => {
    const c = await page("revised");
    expect(bylineLabels(c)).toEqual(["Published", "Updated", "Read"]);
    expect(c.querySelector(".byline time[datetime='2026-11-20']")).not.toBeNull();
    expect(c.querySelector(".rail-date")).toHaveTextContent(`Updated ${formatDate("2026-11-20")}`);
  });
});
