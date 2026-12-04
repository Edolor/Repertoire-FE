import { describe, it, expect } from "vitest";
import { rehypeCharts } from "./charts";
import { rehypeFlow } from "./flow";
import { rehypeStrayDirectives } from "./directives";
import { run } from "./test-utils";

const table = "<table><thead><tr><th>Name</th><th>Score</th></tr></thead><tbody><tr><td>A</td><td>3</td></tr></tbody></table>";
const pipeline = (html: string) => run(html, rehypeCharts, rehypeFlow, rehypeStrayDirectives);

describe("rehypeStrayDirectives", () => {
  it("passes once the chart and flow lines have been used", () => {
    const html =
      `<p>A scored 3.</p>${table}<p>{chart=bar col=2 title="Scores"}</p>` +
      '<ul><li>One</li><li>Two</li></ul><p>{flow title="Steps"}</p>';
    expect(() => pipeline(html)).not.toThrow();
  });

  it("stops the build on a chart line that is not under a table", () => {
    expect(() => pipeline('<p>Intro.</p><p>{chart=bar col=2 title="Scores"}</p>')).toThrow(
      /\{chart=bar col=2 title="Scores"\}.*right after its table/,
    );
  });

  it("stops the build on a malformed chart line", () => {
    expect(() => pipeline(`<p>A scored 3.</p>${table}<p>{chart bar col=2 title="Scores"}</p>`)).toThrow(
      /was not turned into a chart or flow/,
    );
  });

  it("stops the build on a flow line that is not under a list, even nested", () => {
    expect(() => pipeline('<blockquote><p>{flow title="Steps"}</p></blockquote>')).toThrow(/\{flow title="Steps"\}/);
  });

  it("leaves prose that only mentions the syntax in code alone", () => {
    expect(() => pipeline("<p><code>{chart=bar}</code> draws a bar chart.</p>")).not.toThrow();
    expect(() => pipeline("<p>Charts use a {chart} line.</p>")).not.toThrow();
  });
});
