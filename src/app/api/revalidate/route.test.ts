import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { revalidatePath } from "next/cache";
import { POST } from "./route";

const SECRET = "shared-secret";

const request = (body: unknown, secret?: string) =>
  new Request("https://site.test/api/revalidate", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(secret === undefined ? {} : { "x-revalidate-secret": secret }),
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

describe("POST /api/revalidate", () => {
  beforeEach(() => {
    vi.stubEnv("REVALIDATE_SECRET", SECRET);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rejects missing secret 401", async () => {
    const res = await POST(request({ path: "/about" }));
    expect(res.status).toBe(401);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects a wrong secret 401, whatever its length", async () => {
    for (const secret of ["shared-secreT", "x", `${SECRET}-and-more`, ""]) {
      const res = await POST(request({ path: "/about" }, secret));
      expect(res.status).toBe(401);
    }
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects other paths 400", async () => {
    for (const path of ["/", "/work", "/about/", "/about?x=1", 42]) {
      const res = await POST(request({ path }, SECRET));
      expect(res.status).toBe(400);
    }
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects a body that is not JSON 400", async () => {
    const res = await POST(request("path=/about", SECRET));
    expect(res.status).toBe(400);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("503 when REVALIDATE_SECRET unset", async () => {
    vi.stubEnv("REVALIDATE_SECRET", "");
    // An empty header must not match an empty secret.
    for (const secret of [undefined, "", SECRET]) {
      const res = await POST(request({ path: "/about" }, secret));
      expect(res.status).toBe(503);
    }
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("revalidates /about with the right secret", async () => {
    const res = await POST(request({ path: "/about" }, SECRET));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ revalidated: true });
    expect(revalidatePath).toHaveBeenCalledTimes(1);
    expect(revalidatePath).toHaveBeenCalledWith("/about");
  });
});
