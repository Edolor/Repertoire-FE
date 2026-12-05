"use client";

import { showToast } from "@/lib/toast";
import { playTick } from "@/lib/sound";

/** Copies a value to the clipboard and confirms via a toast. */
export function CopyButton({
  value,
  label,
  className,
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      playTick();
      showToast(`copied ${label ?? value}`);
    } catch {
      showToast("copy failed. select and copy manually");
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${label ?? value}`}
      className={
        className ??
        "inline-flex h-11 min-w-[2.75rem] items-center justify-center rounded-[2px] border border-divider px-2 font-mono text-[12px] font-medium uppercase tracking-[0.08em] text-text/70 transition-colors duration-150 hover:border-text/40 hover:text-text sm:h-8 sm:min-w-0"
      }
    >
      copy
    </button>
  );
}
