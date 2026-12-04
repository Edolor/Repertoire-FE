import { publishedPosts } from "@/lib/content";
import { SITE_URL as SITE } from "@/lib/seo";
// Cleaned for feed readers at content build (velite.config.ts, complete).
import feedHtml from "../../../.velite/feed-html.json";

// JSON Feed 1.1 (https://www.jsonfeed.org/version/1.1/).
export function GET() {
  const feed = {
    version: "https://jsonfeed.org/version/1.1",
    title: "Aghoghomena Akasukpe: Writing",
    home_page_url: `${SITE}/writing`,
    feed_url: `${SITE}/feed.json`,
    description: "Building and breaking agent systems.",
    authors: [{ name: "Aghoghomena Akasukpe" }],
    language: "en",
    items: publishedPosts.map((p) => ({
      id: `${SITE}${p.permalink}`,
      url: `${SITE}${p.permalink}`,
      title: p.title,
      summary: p.description,
      content_html: (feedHtml as Record<string, string>)[p.slug] ?? p.body,
      date_published: new Date(p.date).toISOString(),
      tags: p.tags,
    })),
  };
  return Response.json(feed, {
    headers: { "Cache-Control": "public, max-age=3600" },
  });
}
