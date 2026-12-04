"use client";

import { useEffect, useRef, useState } from "react";
import { Lightbox } from "@/components/primitives/Lightbox";
import { enhanceArticle, type Zoom } from "@/components/article/enhance";
import { cn } from "@/lib/cn";

/**
 * Renders compiled-markdown article HTML and progressively enhances it
 * (zoomable figures, code copy buttons, heading links, chart draw-in; see
 * enhanceArticle). Used by the post page and the desktop reader window,
 * which passes the article's permalink so copied links point at the article.
 * CSP-safe: no eval, no remote assets. Enhancement is additive, so the
 * article is fully readable even if this never hydrates.
 */
export function ArticleBody({
  html,
  className,
  permalink,
}: {
  html: string;
  className?: string;
  permalink?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<Zoom | null>(null);

  useEffect(
    () => (ref.current ? enhanceArticle(ref.current, { onZoom: setZoom, permalink }) : undefined),
    [html, permalink],
  );

  return (
    <>
      <div ref={ref} className={cn("prose", className ?? "mt-10")} dangerouslySetInnerHTML={{ __html: html }} />
      {zoom && <Lightbox src={zoom.src} alt={zoom.alt} tone={zoom.tone} onClose={() => setZoom(null)} />}
    </>
  );
}
