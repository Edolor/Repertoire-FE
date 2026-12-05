import { cn } from "@/lib/cn";
import { sectionNumber } from "@/content/sections";
import { Prompt } from "./Cursor";

type SectionProps = {
  id: string;
  eyebrow?: string;
  title?: React.ReactNode;
  intro?: React.ReactNode;
  /** Extra lines under the intro, kept with the heading (sticky in split). */
  aside?: React.ReactNode;
  /** Heading in a sticky left column on large screens, content on the right. */
  split?: boolean;
  className?: string;
  children: React.ReactNode;
};

/**
 * Deep-linkable landmark section. The eyebrow uses the `>` prompt motif as
 * its anchor. Real <section> with an aria-labelledby heading for landmarks.
 * The oversized index watermark is derived from the section's position in
 * HOME_SECTIONS (see @/content/sections), never passed in by hand.
 */
export function Section({
  id,
  eyebrow,
  title,
  intro,
  aside,
  split = false,
  className,
  children,
}: SectionProps) {
  const headingId = `${id}-heading`;
  const index = sectionNumber(id);
  const head = (
    <>
      {eyebrow && (
        <p className="t-label relative mb-3 flex items-center gap-2.5">
          {index && (
            <>
              <span className="bloom-accent tabular-nums text-link">{index}</span>
              <span aria-hidden className="h-[0.9em] w-px bg-divider" />
            </>
          )}
          {/* One accent mark per eyebrow: the number when there is one. */}
          <span>
            {!index && <Prompt className="mr-2" />}
            {eyebrow}
          </span>
        </p>
      )}
      {title && (
        <h2 id={headingId} className="t-h2 relative max-w-3xl text-text sm:pr-24 lg:pr-0">
          {title}
        </h2>
      )}
      {intro && (
        <div className="mt-3 max-w-2xl text-base leading-[1.55] text-text/70">
          {intro}
        </div>
      )}
      {aside}
    </>
  );
  const spaced = title || intro || aside;
  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={cn(
        "relative mx-auto w-full max-w-content px-gutter py-10 sm:py-12 lg:py-16",
        className,
      )}
    >
      {/* Editorial asymmetry: a faint index numeral whose ink ends on the
          column's right edge (the margin cancels the glyphs' side bearing).
          Left out of the split layout, where it would only mark an empty
          column. */}
      {index && !split && (
        <span
          aria-hidden
          className="pointer-events-none absolute right-5 top-10 -mr-[0.065em] hidden select-none font-mono text-[5rem] font-bold leading-[0.75] text-text/[0.045] sm:right-8 sm:top-12 sm:block lg:top-16 lg:text-[5.5rem]"
        >
          {index}
        </span>
      )}
      {split ? (
        <div className="lg:grid lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-12">
          <div className="relative lg:sticky lg:top-24 lg:self-start">{head}</div>
          <div className="mt-6 sm:mt-8 lg:mt-0">{children}</div>
        </div>
      ) : (
        <>
          {head}
          <div className={cn(spaced ? "mt-6 sm:mt-8" : "")}>{children}</div>
        </>
      )}
    </section>
  );
}

export function DashedDivider({
  className,
  vertical = false,
}: {
  className?: string;
  vertical?: boolean;
}) {
  return (
    <div
      role="separator"
      aria-hidden="true"
      className={cn(vertical ? "divider-dashed-y" : "divider-dashed", className)}
    />
  );
}
