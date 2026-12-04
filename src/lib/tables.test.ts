import { describe, it, expect } from "vitest";
import { wrapTables } from "@/lib/tables";

describe("wrapTables", () => {
  it("wraps each table in its own scroll box and leaves the rest alone", () => {
    const html =
      "<p>a</p><table><tr><td>1</td></tr></table><p>b</p><table class=\"x\"><tr><td>2</td></tr></table>";
    expect(wrapTables(html)).toBe(
      '<p>a</p><div class="table-wrap" role="region" aria-label="Table" tabindex="0"><table><tr><td>1</td></tr></table></div>' +
        '<p>b</p><div class="table-wrap" role="region" aria-label="Table" tabindex="0"><table class="x"><tr><td>2</td></tr></table></div>',
    );
  });

  it("returns HTML without tables unchanged", () => {
    expect(wrapTables("<p>plain</p>")).toBe("<p>plain</p>");
  });
});
