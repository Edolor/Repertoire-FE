import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { PERSON } from "@/content/site";

export type BylineField = { label: string; value: ReactNode; wide?: boolean };

// The same name and role as the rest of the site (JSON-LD, llms.txt, OG images).
export const AUTHOR = { name: PERSON.name, role: PERSON.role, href: "/about" };

/**
 * The row under the dek: who wrote it, the facts a reader checks first
 * (published, updated, read time; or year and role), and a way to get in
 * touch. Hairlines above and below, no photo until a real one exists.
 */
export function Byline({ fields }: { fields: BylineField[] }) {
  const short = fields.filter((f) => !f.wide);
  const wide = fields.filter((f) => f.wide);
  const list = (items: BylineField[], className: string) => (
    <dl className={className}>
      {items.map((f) => (
        <div key={f.label} className={cn("byline-field", f.wide && "is-wide")}>
          <dt>{f.label}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <div className="byline">
      <div className="byline-row">
        <div className="byline-author">
          <Link href={AUTHOR.href} className="byline-name">
            {AUTHOR.name}
          </Link>
          <span className="byline-role">{AUTHOR.role}</span>
        </div>
        {short.length > 0 && list(short, "byline-fields")}
        <Link
          href="/#contact"
          className="byline-contact"
          data-umami-event="get-in-touch"
          data-umami-event-place="byline"
        >
          Contact
        </Link>
      </div>
      {wide.length > 0 && list(wide, "byline-fields byline-more")}
    </div>
  );
}
