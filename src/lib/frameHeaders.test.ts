import { afterEach, describe, expect, it, vi } from "vitest";

type Header = { key: string; value: string };
type Rule = { source: string; headers: Header[] };

// next.config.js reads its env vars when loaded, so each case loads it fresh.
async function siteHeaders(console?: string) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_CONSOLE_ORIGIN", console ?? "");
  const mod = await import("../../next.config.js");
  const config = (mod.default ?? mod) as { headers: () => Promise<Rule[]> };
  const rules = await config.headers();
  const all = rules.find((r) => r.source === "/(.*)")!;
  const get = (key: string) => all.headers.find((h) => h.key === key)?.value;
  const ancestors = get("Content-Security-Policy")
    ?.split(";")
    .map((d) => d.trim())
    .find((d) => d.startsWith("frame-ancestors"));
  return { xfo: get("X-Frame-Options"), ancestors };
}

describe("site framing headers", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("deny every frame when no console is set", async () => {
    expect(await siteHeaders()).toEqual({ xfo: "DENY", ancestors: "frame-ancestors 'none'" });
  });

  it("let only the console origin frame the site", async () => {
    expect(await siteHeaders("https://command.aghoghomena.com/heatmap?x=1")).toEqual({
      xfo: undefined,
      ancestors: "frame-ancestors https://command.aghoghomena.com",
    });
  });

  it.each([
    "command.aghoghomena.com",
    "https://a.com https://b.com",
    "javascript:alert(1)",
    "data:text/html,x",
  ])(
    "deny every frame for a console value that is not a web origin: %s",
    async (value) => {
      expect(await siteHeaders(value)).toEqual({
        xfo: "DENY",
        ancestors: "frame-ancestors 'none'",
      });
    },
  );
});
