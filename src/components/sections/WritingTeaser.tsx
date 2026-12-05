import Link from "next/link";
import { Section } from "@/components/primitives/Section";
import { publishedPosts, formatDate } from "@/lib/content";
import { RowArrow } from "./RowArrow";

export function WritingTeaser() {
  const latest = publishedPosts.slice(0, 3);
  return (
    <Section
      id="writing"
      eyebrow="Writing"
      title="Notes on building and measuring AI agents"
      intro={
        <Link href="/writing" className="hit link-underline text-link">
          Full index &amp; RSS &gt;
        </Link>
      }
    >
      {/* From sm the list is pulled out by the rows' padding, so the rules
          and the hover fill share one width and the text stays on the
          column edge. */}
      <ul className="divide-y divide-divider border-y border-divider sm:-mx-4">
        {latest.map((p) => (
          <li key={p.slug}>
            {/* Hover fill and title colour live in globals.css (.row-fill). */}
            <Link
              href={p.permalink}
              className="row-fill flex flex-col gap-3 py-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6 sm:px-4"
            >
              <span aria-hidden className="row-fill-bg" />
              <div className="min-w-0 max-w-2xl">
                <h3 className="t-item row-fill-ink">{p.title}</h3>
                <p className="mt-1.5 max-w-[34rem] text-[15px] leading-normal text-text/70">
                  {p.description}
                </p>
              </div>
              <span className="t-label shrink-0 whitespace-nowrap sm:min-w-[10rem] sm:text-right">
                {formatDate(p.date)} · {p.metadata.readingTime} min
              </span>
              <RowArrow />
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
