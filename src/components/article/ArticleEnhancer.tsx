"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Lightbox } from "@/components/primitives/Lightbox";
import { enhanceArticle, type Zoom } from "./enhance";

/**
 * Client enhancement for an article body rendered on the server (a case
 * study's prose parts and media). The posts and the desktop reader use
 * ArticleBody, which does the same for an HTML string.
 */
export function ArticleEnhancer({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<Zoom | null>(null);
  useEffect(() => (ref.current ? enhanceArticle(ref.current, { onZoom: setZoom }) : undefined), []);
  return (
    <div ref={ref} className={className}>
      {children}
      {zoom && <Lightbox src={zoom.src} alt={zoom.alt} tone={zoom.tone} onClose={() => setZoom(null)} />}
    </div>
  );
}
