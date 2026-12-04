/**
 * The article pipeline, in order. velite.config.ts slots rehype-highlight in
 * between: charts and tables must read the plain table before anything else
 * touches it, and code figures wrap <pre> after highlighting has tokenised it.
 * Headings go last so ids never collide with figure and note ids.
 *
 * The plugins act on top-level blocks only. A heading, table, image, list or
 * callout nested in a quote, list item or HTML wrapper is left as it is.
 */
export { rehypeTakeaways } from "./takeaways";
export { rehypeCallouts } from "./callouts";
export { rehypeMarginNotes } from "./margin-notes";
export { rehypeCharts } from "./charts";
export { rehypeTables } from "./tables";
export { rehypeFlow } from "./flow";
export { rehypeStrayDirectives } from "./directives";
export { rehypeFigures } from "./figures";
export { rehypeCodeFigures, rehypeInlineCode } from "./code";
export { rehypeHeadings } from "./headings";
