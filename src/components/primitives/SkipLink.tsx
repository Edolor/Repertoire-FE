"use client";

/**
 * Skip link that moves keyboard focus into <main>, not just the scroll
 * position, so the next Tab lands on the first control in the content.
 */
export function SkipLink() {
  return (
    <a
      href="#main"
      onClick={(e) => {
        const main = document.getElementById("main");
        if (!main) return;
        e.preventDefault();
        // Keep the smooth-scroll handler from treating this as a nav click.
        e.stopPropagation();
        main.focus({ preventScroll: true });
        main.scrollIntoView({ block: "start" });
        history.replaceState(null, "", "#main");
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-accent focus:px-4 focus:py-2 focus:font-mono focus:text-sm focus:text-accent-fg"
    >
      Skip to content
    </a>
  );
}
