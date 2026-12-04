import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/cn";

export type Fact = { label: string; value: ReactNode };
export type FactLink = { label: string; href: string };

/** Links for a case study's facts: same-site links stay in the tab. */
export function FactLinks({ links }: { links: FactLink[] }) {
  return (
    <ul className="fact-links">
      {links.map(({ label, href }) => {
        const external = !href.startsWith("/");
        return (
          <li key={label}>
            <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {label}
              {external && <ExternalLink aria-hidden size={14} strokeWidth={1.5} />}
              {external && <span className="sr-only"> (opens in a new tab)</span>}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Role / Year / Stack / Links for a case study with no sections: key/value
 * rows in the rail at 1280px and up, a two-column table under the byline
 * below that.
 */
export function FactsRail({ facts, variant }: { facts: Fact[]; variant: "rail" | "inline" }) {
  return (
    <dl className={cn("facts", variant === "rail" ? "facts-rail" : "facts-inline")}>
      {facts.map((f) => (
        <div key={f.label} className="fact">
          <dt>{f.label}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
