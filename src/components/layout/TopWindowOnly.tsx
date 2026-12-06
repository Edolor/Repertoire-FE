"use client";

import { useEffect, useState, type ReactNode } from "react";
import { framed } from "@/lib/clickHeat";

/**
 * Renders its children only in a page that is not inside a frame, and only
 * after mount, so the owner's own heatmap preview never loads analytics.
 */
export function TopWindowOnly({ children }: { children: ReactNode }) {
  const [top, setTop] = useState(false);
  useEffect(() => setTop(!framed(window)), []);
  return top ? <>{children}</> : null;
}
