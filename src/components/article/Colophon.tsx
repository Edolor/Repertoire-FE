import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PERSON } from "@/content/site";

/**
 * The end of every article: a hairline, one sentence about the author, a way
 * to get in touch, and the next piece of the same kind.
 */
export function Colophon({ next }: { next?: { title: string; href: string } }) {
  return (
    <footer className="colophon">
      <p className="colophon-line">
        {PERSON.outcome}{" "}
        <Link
          href="/#contact"
          className="colophon-contact"
          data-umami-event="get-in-touch"
          data-umami-event-place="article-end"
        >
          Get in touch
        </Link>
        .
      </p>
      {next && (
        <p className="colophon-next">
          <span className="colophon-next-label">Next</span>
          <Link href={next.href} className="colophon-next-link">
            <span>{next.title}</span>
            <ArrowRight aria-hidden size={16} strokeWidth={1.5} />
          </Link>
        </p>
      )}
    </footer>
  );
}
