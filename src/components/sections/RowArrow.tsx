/** Hover-only arrow for link rows; hidden on touch (see .row-fill-arrow). */
export function RowArrow() {
  return (
    <span
      aria-hidden
      className="row-fill-arrow absolute bottom-4 right-4 hidden h-8 w-8 place-items-center rounded-full border border-text/40 text-text sm:grid"
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
