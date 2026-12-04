import type { InlineMedia as InlineMediaData } from "@/content-data";
import { MediaCarousel } from "./MediaCarousel";
import { WorkMedia } from "./WorkMedia";

// On phones the media runs edge to edge (the article has px-5 there), so the
// clips are as large as the screen allows. From sm up it widens past the text.
export const BLEED = "my-10 -mx-5 sm:-mx-8 min-[900px]:-mx-16";

/** Media set into a case-study body: one item as a figure, more as a carousel. */
export function InlineMedia({ media }: { media: InlineMediaData }) {
  const { items, caption } = media;

  if (items.length === 1) {
    const [m] = items;
    return (
      <figure className={BLEED}>
        <div className="overflow-hidden border-y border-divider bg-bg sm:border">
          <WorkMedia item={m} live expandable className="h-auto" />
        </div>
        {(m.caption ?? caption) && (
          <figcaption className="mt-2 px-5 text-sm text-text/60 sm:px-0">
            {m.caption ?? caption}
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <figure className={BLEED}>
      <MediaCarousel items={items} label={caption ?? items[0].alt} />
      {caption && (
        <figcaption className="mx-5 mt-2 border-t border-divider pt-2 text-sm text-text/55 sm:mx-0">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
