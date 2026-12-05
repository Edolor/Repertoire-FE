"use client";

import { useEffect, useRef } from "react";

/**
 * Opens the first <details> inside it once mounted, on screens 768px and
 * up. Phones start with every item closed so the list stays short. Done
 * after mount so the server HTML and the first client render agree.
 */
export function OpenFirstFromMd({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!window.matchMedia("(min-width: 768px)").matches) return;
    const first = ref.current?.querySelector("details");
    if (first) first.open = true;
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
