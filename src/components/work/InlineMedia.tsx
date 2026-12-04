import type { InlineMedia as InlineMediaData } from "@/content-data";
import { MediaCarousel } from "./MediaCarousel";
import { WorkMedia } from "./WorkMedia";
import { InlineCode, plainCaption } from "@/components/article/InlineCode";

// On phones the media runs edge to edge (the article has 20px gutters there),
// so the clips are as large as the screen allows. From 1280px it breaks out
// to the wide measure: left edge on the text, out over the notes column.
export const BLEED = "my-10 max-md:-mx-5 fig-wide";

/** Media set into a case-study body: one item as a figure, more as a carousel. */
export function InlineMedia({ media }: { media: InlineMediaData }) {
  const { items, caption } = media;

  if (items.length === 1) {
    const [m] = items;
    return (
      <figure className={BLEED}>
        <div className="overflow-hidden border-y border-divider bg-bg md:border">
          <WorkMedia item={m} live expandable className="h-auto" />
        </div>
        {(m.caption ?? caption) && (
          <figcaption className="mt-2 text-sm text-text/70 max-md:px-5">
            <InlineCode text={(m.caption ?? caption)!} />
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <figure className={BLEED}>
      <MediaCarousel items={items} label={plainCaption(caption ?? items[0].alt)} />
      {caption && (
        <figcaption className="mt-2 border-t border-divider pt-2 text-sm text-text/70 max-md:mx-5">
          <InlineCode text={caption} />
        </figcaption>
      )}
    </figure>
  );
}
