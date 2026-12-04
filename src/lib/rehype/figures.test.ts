import { describe, it, expect } from "vitest";
import { rehypeFigures, shortTitle } from "./figures";
import { dom, run } from "./test-utils";

describe("rehypeFigures", () => {
  it("turns an image paragraph into a figure with its title as the caption", () => {
    const out = dom(run('<p><img src="/a.webp" alt="A chart" title="What to look at."></p>', rehypeFigures));
    const fig = out.querySelector("figure")!;
    expect(fig.querySelector("img")!.hasAttribute("title")).toBe(false);
    expect(fig.querySelector("figcaption")!.textContent).toBe("What to look at.");
    // One figure: no number.
    expect(fig.querySelector(".fig-num")).toBeNull();
  });

  it("renders backtick spans in a caption as code", () => {
    const out = dom(run('<p><img src="/a.webp" alt="x" title="Output of `create-next-app` here"></p>', rehypeFigures));
    const cap = out.querySelector("figcaption")!;
    expect(cap.querySelector("code")!.textContent).toBe("create-next-app");
    expect(cap.textContent).toBe("Output of create-next-app here");
  });

  it("renders backtick spans in a raw HTML figure caption as code", () => {
    const html = "<figure><ol></ol><figcaption><b>Steps.</b> Calls `get_message` first.</figcaption></figure>";
    const cap = dom(run(html, rehypeFigures)).querySelector("figcaption")!;
    expect(cap.querySelector("code")!.textContent).toBe("get_message");
    expect(cap.textContent).toBe("Steps. Calls get_message first.");
  });

  it("wraps an uncaptioned image too, so zoom applies", () => {
    const out = dom(run('<p><img src="/a.webp" alt="x"></p>', rehypeFigures));
    expect(out.querySelector("figure img")).not.toBeNull();
    expect(out.querySelector("figcaption")).toBeNull();
  });

  it("numbers captioned figures when there are two or more", () => {
    const html =
      '<figure><img src="/a.webp" alt=""><figcaption><b>First finding</b>, and more. Then this.</figcaption></figure>' +
      '<figure><img src="/b.webp" alt=""></figure>' +
      '<p><img src="/c.webp" alt="" title="Second caption. With more."></p>';
    const out = dom(run(html, rehypeFigures));
    const figs = out.querySelectorAll("figure[data-label]");
    expect([...figs].map((f) => f.getAttribute("data-label"))).toEqual(["Fig 1", "Fig 2"]);
    expect(figs[0].id).toBe("fig-1");
    expect(figs[0].getAttribute("data-title")).toBe("First finding");
    expect(figs[1].getAttribute("data-title")).toBe("Second caption");
    expect(figs[0].querySelector("figcaption")!.textContent).toBe("Fig 1 First finding, and more. Then this.");
  });

  it("leaves tables and code to their own numbering", () => {
    const html =
      '<figure class="table-figure"><table></table><figcaption>Table caption.</figcaption></figure>' +
      '<figure class="code-figure"><pre></pre><figcaption>Code.</figcaption></figure>' +
      '<p><img src="/a.webp" alt="" title="Only image."></p>';
    const out = dom(run(html, rehypeFigures));
    expect(out.querySelectorAll("[data-label]")).toHaveLength(0);
    expect(out.querySelectorAll(".fig-num")).toHaveLength(0);
  });

  it("always numbers a chart, filling its caption slot", () => {
    const html = '<figure class="chart" data-title="Cost"><figcaption><span class="fig-num"></span><span class="fig-title">Cost</span></figcaption></figure>';
    const fig = dom(run(html, rehypeFigures)).querySelector("figure")!;
    expect(fig.getAttribute("data-label")).toBe("Fig 1");
    expect(fig.querySelector(".fig-num")!.textContent).toBe("Fig 1");
    expect(fig.getAttribute("data-figure")).toBe("chart");
  });

  it("shortens a long caption for the rail at a word boundary", () => {
    const long = shortTitle({
      type: "element",
      tagName: "figcaption",
      properties: {},
      children: [{ type: "text", value: "word ".repeat(30) }],
    });
    // 61 characters would end inside the 13th "word"; the cut drops it whole.
    expect(long).toBe(`${Array.from({ length: 12 }, () => "word").join(" ")}…`);
  });
});
