import { publishedPosts, publishedWork } from "@/lib/content";
import type { RouteCandidate } from "@/lib/route-suggest";

// Everything a mistyped link could have meant: the section pages plus every
// published case study and post. The 404 page builds this on the server so
// the client gets titles and hrefs only, not the content bodies.
export const ROUTE_CANDIDATES: RouteCandidate[] = [
  { href: "/work", title: "Work", kind: "Page" },
  { href: "/writing", title: "Writing", kind: "Page" },
  { href: "/about", title: "About", kind: "Page" },
  { href: "/research", title: "Research", kind: "Page" },
  ...publishedWork.map((w) => ({ href: w.permalink, title: w.title, kind: "Case study" })),
  ...publishedPosts.map((p) => ({ href: p.permalink, title: p.title, kind: "Writing" })),
];
