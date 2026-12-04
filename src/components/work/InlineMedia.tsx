import type { InlineMedia as InlineMediaData } from "@/content-data";
import { MediaCarousel } from "./MediaCarousel";
import { WorkMedia } from "./WorkMedia";

/** Media set into a case-study body: one item as a figure, more as a carousel. */
export function InlineMedia({ media }: { media: InlineMediaData }) {
  const { items, caption } = media;

  if (items.length === 1) {
    const [m] = items;
    return (
      <figure className="my-10 sm:-mx-16">
        <div className="overflow-hidden border border-divider bg-bg">
          <WorkMedia item={m} live className="h-auto" />
        </div>
        {(m.caption ?? caption) && (
          <figcaption className="mt-2 text-sm text-text/60">
            {m.caption ?? caption}
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <figure className="my-10 sm:-mx-16">
      <MediaCarousel items={items} label={caption ?? items[0].alt} />
      {caption && (
        <figcaption className="mt-2 border-t border-divider pt-2 text-sm text-text/55">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
