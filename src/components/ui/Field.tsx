import { forwardRef } from "react";
import { cn } from "@/lib/cn";

const base =
  // 16px below sm so iOS does not zoom the page on focus. The focus ring
  // alone marks focus; the border stays put so there is one indicator.
  "w-full border border-divider bg-bg px-3 py-2.5 text-base text-text/90 transition-colors duration-150 placeholder:text-text/60 hover:border-text/40 focus-visible:outline-offset-0 disabled:opacity-50 sm:text-sm";

export const Input = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(base, className)} {...props} />
));
Input.displayName = "Input";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(base, "resize-y", className)} {...props} />
));
Textarea.displayName = "Textarea";

export function Label({
  children,
  htmlFor,
  className,
}: {
  children: React.ReactNode;
  htmlFor: string;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn(
        "t-label mb-1.5 block",
        className,
      )}
    >
      {children}
    </label>
  );
}
