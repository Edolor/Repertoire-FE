import { describe, expect, it, vi } from "vitest";

vi.mock("next/script", () => ({
  default: (props: Record<string, unknown>) => ({ type: "script", props }),
}));

import { Analytics } from "./Analytics";

type El = { props: Record<string, unknown> } | null;

describe("Analytics", () => {
  it("renders nothing without a script address", () => {
    vi.stubEnv("NEXT_PUBLIC_ANALYTICS_SRC", "");
    vi.stubEnv("NEXT_PUBLIC_UMAMI_WEBSITE_ID", "abc");
    expect(Analytics()).toBeNull();
  });

  it("loads Umami with its site id and Do Not Track honoured", () => {
    vi.stubEnv("NEXT_PUBLIC_ANALYTICS_SRC", "https://stats.aghoghomena.com/script.js");
    vi.stubEnv("NEXT_PUBLIC_UMAMI_WEBSITE_ID", "abc");
    const el = Analytics() as unknown as El;
    expect(el?.props).toMatchObject({
      src: "https://stats.aghoghomena.com/script.js",
      "data-website-id": "abc",
      "data-do-not-track": "true",
    });
  });

  it("still supports Plausible", () => {
    vi.stubEnv("NEXT_PUBLIC_ANALYTICS_SRC", "https://plausible.io/js/script.js");
    vi.stubEnv("NEXT_PUBLIC_UMAMI_WEBSITE_ID", "");
    vi.stubEnv("NEXT_PUBLIC_ANALYTICS_DOMAIN", "aghoghomena.com");
    const el = Analytics() as unknown as El;
    expect(el?.props).toMatchObject({ "data-domain": "aghoghomena.com" });
  });
});
