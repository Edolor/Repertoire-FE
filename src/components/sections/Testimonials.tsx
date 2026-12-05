import { TESTIMONIALS } from "@/content/site";
import { Avatar } from "@/components/primitives/Avatar";
import { Eyebrow } from "@/components/primitives/Eyebrow";

// Fully attributed, no carousel. Excerpts link to the originals.
export function Testimonials({ className }: { className?: string }) {
  return (
    <div className={className}>
      <Eyebrow>what people who worked with me say</Eyebrow>
      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-x-16">
        {TESTIMONIALS.map((t) => (
          <figure
            key={t.name}
            className="flex h-full flex-col rounded-md border border-divider bg-surface p-6"
          >
            <blockquote className="max-w-[60ch] text-[15px] leading-normal text-text/80">
              &ldquo;{t.quote}&rdquo;
            </blockquote>
            <figcaption className="mt-auto flex items-start gap-3 pt-4">
              <Avatar
                seed={t.name}
                look={"look" in t ? t.look : undefined}
                size={40}
                className="shrink-0 border border-divider"
              />
              <div className="min-w-0">
                <p className="text-[15px] font-medium leading-tight text-text">
                  {t.name}
                </p>
                <p className="mt-0.5 text-[13px] text-text/70">{t.title}</p>
                <p className="t-label mt-1">{t.relationship}</p>
                <a
                  href={t.href}
                  target="_blank"
                  rel="noreferrer"
                  className="hit link-underline mt-2 inline-block font-mono text-xs text-link"
                >
                  full recommendation on LinkedIn &gt;
                </a>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
