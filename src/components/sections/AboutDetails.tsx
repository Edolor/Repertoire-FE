"use client";

import { useState } from "react";
import Image from "next/image";
import { formatMonthYear } from "@/lib/date";
import { useAboutQuery } from "@/hooks/useQueries";
import { useResume } from "@/context/ResumeContext/ResumeContext";
import { Button } from "@/components/ui/Button";
import type {
  AboutProps,
  BaseExperienceProps,
  BaseHonourProps,
} from "@/types/About.types";

// Google Drive banner, served through Next's image optimizer: Next fetches
// it server-side (following Drive's redirect) and re-serves it same-origin,
// so it is immune to client CSP / cross-origin redirect issues. Still fails
// closed: a fetch failure drops the image and the text card stands alone.
function Banner({ src, alt }: { src: string; alt: string }) {
  const [ok, setOk] = useState(true);
  if (!src || !ok) return null;
  return (
    <Image
      src={src}
      alt={alt}
      width={112}
      height={112}
      loading="lazy"
      onError={() => setOk(false)}
      sizes="56px"
      className="h-14 w-14 shrink-0 rounded-[2px] bg-bg object-contain"
    />
  );
}

function ExperienceList({ items }: { items: BaseExperienceProps[] }) {
  if (items.length === 0)
    return <p className="text-[15px] text-text/70">Nothing here yet.</p>;
  // Two lines a row: employer with dates on the right, then the role and a
  // muted location. Phones stack the dates above the role.
  return (
    <ul className="divide-y divide-divider border-y border-divider">
      {items.map((e, i) => (
        <li key={`${e.institution}-${i}`} className="py-3.5">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <p className="font-medium text-text">{e.institution}</p>
            <p className="t-label shrink-0 whitespace-nowrap">
              {formatMonthYear(e.start_date)} to{" "}
              {e.end_date ? formatMonthYear(e.end_date) : "present"}
            </p>
          </div>
          <p className="mt-1 text-[15px] leading-normal text-text/90">
            {e.about}
            {/* Non-breaking spaces hold the dot to both neighbours, so a
                wrapped line never starts or ends on it. */}
            {e.location && (
              <span className="text-text/70">{"\u00a0·\u00a0"}{e.location}</span>
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}

function HonourList({ items }: { items: BaseHonourProps[] }) {
  if (items.length === 0)
    return <p className="text-[15px] text-text/70">Nothing here yet.</p>;
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((h, i) => (
        <li
          key={`${h.title}-${i}`}
          className="flex items-start gap-4 rounded-md border border-divider bg-surface p-4 sm:p-6"
        >
          {/* A small inline badge keeps the grid short. */}
          <Banner src={h.banner} alt={`${h.title}: ${h.about}`} />
          <div className="min-w-0">
            <p className="t-item">{h.title}</p>
            {h.sub_about && (
              <p className="mt-1 font-mono text-xs text-text/70">{h.sub_about}</p>
            )}
            <p className="mt-1.5 text-[15px] leading-normal text-text/90">{h.about}</p>
            <p className="t-label mt-2">{formatMonthYear(h.issue_date)}</p>
            {/* The ID gets its own line and breaks anywhere, so a long hash
                fills the line instead of leaving a stub. */}
            {h.certification_no && (
              <p className="t-label mt-1 break-all">ID {h.certification_no}</p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function AboutDetails({
  showResume = true,
  flush = false,
  initialData,
}: {
  showResume?: boolean;
  // flush: drop the top margin (used inside the popup, which has its own
  // header and padding).
  flush?: boolean;
  // Server-fetched data to seed React Query (the /about page passes this so
  // the credentials are in the SSR HTML; the OS popup omits it).
  initialData?: AboutProps;
}) {
  const { data, isLoading, isError, refetch } = useAboutQuery(initialData);
  const { open } = useResume();

  return (
    <div className={flush ? "" : "mt-6"}>
      {showResume && (
        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={open} variant="outline">
            Open resume
          </Button>
        </div>
      )}

      {isLoading && (
        <p className="mt-10 font-mono text-sm text-text/70" aria-live="polite">
          &gt; loading experience &amp; honours…
        </p>
      )}

      {isError && (
        <div className="mt-10 border border-accent/40 bg-accent/5 p-4 font-mono text-sm">
          <p className="text-link">
            &gt; could not load experience &amp; honours.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-2 inline-flex h-9 items-center rounded-[2px] border border-divider px-3 text-text/75 transition-colors duration-150 hover:border-text/40 hover:text-text"
          >
            retry
          </button>
        </div>
      )}

      {data && (
        <div className="mt-10 space-y-10">
          <section aria-labelledby="exp-h">
            <h2 id="exp-h" className="t-item text-text">
              Experience
            </h2>
            <div className="mt-4">
              <ExperienceList items={data.experiences} />
            </div>
          </section>
          <section aria-labelledby="edu-h">
            <h2 id="edu-h" className="t-item text-text">
              Education
            </h2>
            <div className="mt-4">
              <ExperienceList items={data.education} />
            </div>
          </section>
          <section aria-labelledby="awd-h">
            <h2 id="awd-h" className="t-item text-text">
              Awards
            </h2>
            <div className="mt-4">
              <HonourList items={data.awards} />
            </div>
          </section>
          <section aria-labelledby="cert-h">
            <h2 id="cert-h" className="t-item text-text">
              Certifications
            </h2>
            <div className="mt-4">
              <HonourList items={data.certifications} />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
