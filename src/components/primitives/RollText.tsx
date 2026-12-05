import { cn } from "@/lib/cn";

/**
 * Label that rolls up to an identical copy when its .roll-host ancestor is
 * hovered or keyboard-focused. The copy is aria-hidden, so the accessible
 * name stays the single label. Styles live in globals.css (.roll).
 */
export function RollText({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("roll", className)}>
      <span className="roll-a">{children}</span>
      <span aria-hidden className="roll-b">
        {children}
      </span>
    </span>
  );
}
