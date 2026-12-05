import type { Metadata } from "next";
import { ROUTE_CANDIDATES } from "@/lib/route-candidates";
import { ErrorChrome } from "@/components/errors/ErrorChrome";
import { NotFoundView } from "@/components/errors/NotFoundView";

export const metadata: Metadata = {
  title: "Page not found",
  description: "That path does not resolve.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <ErrorChrome>
      <NotFoundView candidates={ROUTE_CANDIDATES} />
    </ErrorChrome>
  );
}
