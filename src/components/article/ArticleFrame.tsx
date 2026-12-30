import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

/**
 * The shared article grid. At 1280px and up: rail 168 | centre 704 | notes
 * 168, 24px gaps, 1088 in all, lined up with the site header. Below that the
 * rail goes and the centre column is centred, then fills the screen with
 * 20px gutters on phones. Wide figures break out to 896 and the case-study
 * cover to the full 1088, each clamped to the screen.
 */
export function ArticleFrame({
  cover,
  head,
  bar,
  rail,
  long,
  children,
  end,
}: {
  /** Case-study cover, full width, above everything. */
  cover?: ReactNode;
  /** Eyebrow, title, dek and byline. */
  head: ReactNode;
  /** The chapter bar for narrow screens, sticky under the header. */
  bar?: ReactNode;
  rail?: ReactNode;
  /** A piece with three or more sections: rules above its H2s. */
  long?: boolean;
  children: ReactNode;
  end?: ReactNode;
}) {
  return (
    <article className="article">
      {cover && <div className="article-shell article-cover">{cover}</div>}
      <div className="article-shell">
        <div className="article-grid">
          <header className="article-main article-head">{head}</header>
        </div>
      </div>
      {bar}
      <div className="article-shell">
        <div className="article-grid">
          {rail && <aside className="article-rail">{rail}</aside>}
          <div className={cn("article-main article-body", long && "is-long")}>{children}</div>
        </div>
      </div>
      {end && (
        <div className="article-shell">
          <div className="article-grid">
            <div className="article-main">{end}</div>
          </div>
        </div>
      )}
    </article>
  );
}

/** "WRITING / AGENTIC AI / 2026", the first part linking to the index. */
export function Eyebrow({ parts, href }: { parts: string[]; href: string }) {
  const [first, ...rest] = parts;
  return (
    <p className="article-eyebrow">
      <Link href={href} className="whitespace-nowrap">
        {first}
      </Link>
      {/* Each part wraps as a whole, separator included. One wider than the
          screen breaks inside itself. */}
      {rest.map((p) => (
        <Fragment key={p}>
          <wbr />
          <span className="inline-block max-w-full">
            <span aria-hidden className="article-eyebrow-sep">
              /
            </span>
            {p}
          </span>
        </Fragment>
      ))}
    </p>
  );
}

export function TitleBlock({
  eyebrow,
  title,
  dek,
  byline,
  children,
}: {
  eyebrow: ReactNode;
  title: string;
  dek?: string;
  byline: ReactNode;
  children?: ReactNode;
}) {
  return (
    <>
      {eyebrow}
      <h1 className="article-title">{title}</h1>
      {dek && <p className="article-dek">{dek}</p>}
      {byline}
      {children}
    </>
  );
}
