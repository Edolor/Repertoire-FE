/**
 * Wraps every <table> in compiled article HTML in a scroll box, so a wide
 * table scrolls sideways on a phone instead of pushing the page wider.
 * Kept free of imports: velite.config.ts runs it at build time.
 */
export const wrapTables = (html: string): string =>
  html.replace(
    /<table\b[\s\S]*?<\/table>/g,
    (t) => `<div class="table-wrap" role="region" aria-label="Table" tabindex="0">${t}</div>`,
  );
