"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { PERSON } from "@/content/site";
import { isStaleChunkError, hardReload, autoRecoverOnce } from "@/lib/recover";
import { Destinations, ErrorHero } from "./ErrorLayout";
import { TracePanel, type TraceLine } from "./TracePanel";

type ErrorViewProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/**
 * Body of the runtime error boundary. Production shows the digest only:
 * Next strips server messages anyway, and a client message can carry
 * details nobody should see. Development adds the message to the trace.
 */
export function ErrorView({ error, reset }: ErrorViewProps) {
  const path = usePathname() || "/";
  const stale = isStaleChunkError(error);
  const dev = process.env.NODE_ENV === "development";

  useEffect(() => {
    console.error(error);
  }, [error]);

  // A stale deploy fixes itself with one fresh load.
  useEffect(() => {
    if (stale) autoRecoverOnce();
  }, [stale]);

  const message = dev && error.message ? error.message.slice(0, 180) : "";

  const lines: TraceLine[] = stale
    ? [
        { step: "load chunk", value: "failed", tone: "fail" },
        { step: "cause", value: "a newer build shipped", tone: "dim" },
        { step: "action", value: "reload to latest", tone: "ok" },
      ]
    : [
        { step: "render", value: "failed", tone: "fail" },
        { step: "boundary", value: "app/error", tone: "dim" },
        ...(error.digest ? [{ step: "digest", value: error.digest, tone: "plain" as const }] : []),
        ...(message ? [{ step: "message", value: message, tone: "dim" as const }] : []),
        { step: "logged", value: "yes", tone: "dim" },
        { step: "status", value: "500 render error", tone: "fail" },
      ];

  const summary = stale
    ? "Trace: a file from the previous build failed to load. Reloading to the latest version."
    : `Trace: rendering ${path} failed.${error.digest ? ` Reference ${error.digest}.` : ""}`;

  const subject = `Error on ${path}${error.digest ? ` (ref ${error.digest})` : ""}`;
  const report = `mailto:${PERSON.email}?subject=${encodeURIComponent(subject)}`;

  return (
    <div className="mx-auto w-full max-w-content px-gutter pb-16 pt-6 sm:pb-24 sm:pt-10">
      <ErrorHero
        code={stale ? "Update" : "500"}
        title={stale ? "A new version just shipped." : "Something broke on my side."}
        lede={
          stale ? (
            <p>
              Your browser was holding files from the previous build. Reloading to
              the latest copy.
            </p>
          ) : (
            <p>
              This page threw an error while it rendered. Nothing you did caused it.
              Try again, or reload for a fresh copy. If it keeps happening,{" "}
              <a href={report} className="hit link-underline text-link">
                send me the details
              </a>
              .
            </p>
          )
        }
        actions={
          stale ? (
            <Button type="button" variant="primary" onClick={hardReload} className="w-full sm:w-auto">
              Reload latest
            </Button>
          ) : (
            <>
              <Button type="button" variant="primary" onClick={() => reset()} className="w-full sm:w-auto">
                Try again
              </Button>
              <Button type="button" variant="secondary" onClick={hardReload}>
                Reload
              </Button>
            </>
          )
        }
        panel={
          <TracePanel
            name="trace.500"
            result={stale ? "resolved: reload" : "render: failed"}
            command={stale ? `load ${path}` : `render ${path}`}
            lines={lines}
            summary={summary}
          />
        }
      />
      <Destinations />
    </div>
  );
}
