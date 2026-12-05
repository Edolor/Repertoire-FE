import { cn } from "@/lib/cn";

export function Badge({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[2px] border border-text/15 px-2 py-1 font-mono text-[11px] leading-none text-text/75",
        className,
      )}
    >
      {children}
    </span>
  );
}
