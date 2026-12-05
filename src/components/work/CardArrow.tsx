/**
 * The round arrow at the foot of a work card. Fills when its card (a
 * `group`) is hovered or focused.
 */
export function CardArrow() {
  return (
    <span
      aria-hidden
      className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-text/15 text-text/70 transition-colors duration-150 ease-[cubic-bezier(.4,0,.2,1)] group-hover:border-accent-strong group-hover:bg-accent-strong group-hover:text-accent-fg group-focus-within:border-accent-strong group-focus-within:bg-accent-strong group-focus-within:text-accent-fg motion-reduce:transition-none"
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
