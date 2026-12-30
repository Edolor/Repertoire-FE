"use client";

import { useEffect, useState, type ReactNode } from "react";
import { framed, optedOut } from "@/lib/clickHeat";

/**
 * Renders its children (the analytics script) only after mount, and only for
 * a visit that should be counted: not inside a frame (the owner's heatmap
 * preview) and not from a browser that sends Do Not Track or Global Privacy
 * Control.
 */
export function CountedVisitOnly({ children }: { children: ReactNode }) {
  const [counted, setCounted] = useState(false);
  useEffect(() => setCounted(!framed(window) && !optedOut(navigator)), []);
  return counted ? <>{children}</> : null;
}
