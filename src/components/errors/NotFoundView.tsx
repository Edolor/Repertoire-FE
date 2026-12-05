"use client";

import { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/primitives/Eyebrow";
import { PERSON } from "@/content/site";
import { suggestRoutes, SUGGEST_THRESHOLD, type RouteCandidate } from "@/lib/route-suggest";
import { Destinations, ErrorHero } from "./ErrorLayout";
import { TracePanel, type TraceLine } from "./TracePanel";

export function NotFoundView({ candidates }: { candidates: RouteCandidate[] }) {
  // usePathname has no query or hash, which keeps tracking params out of
  // the trace and the report email.
  const path = usePathname() || "/";
  const suggestions = useMemo(() => suggestRoutes(path, candidates), [path, candidates]);
  const top = suggestions[0];

  // The section the path claims to be in, when it names one that exists.
  const first = path.split("/").filter(Boolean)[0] ?? "";
  const inSection = candidates.filter((c) => c.href.startsWith(`/${first}/`)).length;

  const lines: TraceLine[] = [
    ...(inSection ? [{ step: "section", value: `/${first} (${inSection} pages)`, tone: "dim" as const }] : []),
    { step: "match route", value: "none", tone: "fail" },
    { step: "search content", value: `${candidates.length} candidates`, tone: "dim" },
    { step: "rank", value: "fuzzy slug match", tone: "dim" },
    ...(suggestions.length
      ? suggestions.map((s, i) => ({
          step: i === 0 ? "suggest" : "",
          value: `${s.score.toFixed(2)}  ${s.href}`,
          tone: i === 0 ? ("ok" as const) : ("dim" as const),
        }))
      : [{ step: "suggest", value: `nothing above ${SUGGEST_THRESHOLD.toFixed(2)}`, tone: "dim" as const }]),
    { step: "status", value: "404 not found", tone: "fail" },
  ];

  const summary = top
    ? `Trace: no route matches ${path}. Searched ${candidates.length} pages; the closest is ${top.title}.`
    : `Trace: no route matches ${path}. Searched ${candidates.length} pages; none came close.`;

  const report = `mailto:${PERSON.email}?subject=${encodeURIComponent(`Broken link: ${path}`)}`;

  return (
    <div className="mx-auto w-full max-w-content px-gutter pb-16 pt-6 sm:pb-24 sm:pt-10">
      <ErrorHero
        code="404"
        title="This path doesn't resolve."
        lede={
          <p>
            Nothing on this site lives at{" "}
            <code className="font-mono text-[0.9em] text-text [overflow-wrap:anywhere]">{path}</code>.{" "}
            {top
              ? "The link may be old or carry a typo. The closest pages are below."
              : "The link may be old or mistyped. Every section is one click away below."}
          </p>
        }
        actions={
          <>
            <ButtonLink href="/" variant="primary" className="w-full sm:w-auto">
              Back to home
            </ButtonLink>
            <ButtonLink href={report} variant="secondary">
              Report a broken link
            </ButtonLink>
          </>
        }
        panel={
          <TracePanel
            name="trace.404"
            result="resolved: no route"
            command={`resolve ${path}`}
            lines={lines}
            summary={summary}
          />
        }
      />

      {suggestions.length > 0 && (
        <section aria-labelledby="did-you-mean" className="mt-12 sm:mt-16">
          <Eyebrow as="h2" id="did-you-mean" className="text-text/80">
            Did you mean
          </Eyebrow>
          <ul className="mt-4 divide-y divide-divider border-y border-divider sm:-mx-4">
            {suggestions.map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className="row-fill group flex flex-col gap-1.5 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6 sm:px-4 sm:py-5 sm:pr-10"
                >
                  <span aria-hidden className="row-fill-bg" />
                  <span className="t-item row-fill-ink min-w-0">{s.title}</span>
                  <span className="t-label min-w-0 [overflow-wrap:anywhere] sm:max-w-[50%] sm:shrink-0 sm:text-right">
                    {s.kind}
                    <span aria-hidden className="mx-2 text-text/45">
                      /
                    </span>
                    <span className="normal-case tracking-normal">{s.href}</span>
                    {/* Same trailing arrow as the destinations below, so both
                        lists end on one right edge. */}
                    <span
                      aria-hidden
                      className="ml-3 hidden font-mono text-[13px] normal-case tracking-normal text-text/45 transition-[color,transform] duration-300 ease-[cubic-bezier(.4,0,.2,1)] group-hover:translate-x-1 group-hover:text-link group-focus-visible:translate-x-1 group-focus-visible:text-link motion-reduce:transition-none sm:inline-block"
                    >
                      &rarr;
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Destinations heading={suggestions.length ? "Destinations" : "Start here"} />
    </div>
  );
}
