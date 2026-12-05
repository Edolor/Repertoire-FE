"use client";

import { ErrorChrome } from "@/components/errors/ErrorChrome";
import { ErrorView } from "@/components/errors/ErrorView";

// Root error boundary. It sits outside the (root) group layout, so it
// brings the site chrome along itself. A crash in the chrome lands in
// global-error.tsx instead.
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorChrome>
      <ErrorView error={error} reset={reset} />
    </ErrorChrome>
  );
}
