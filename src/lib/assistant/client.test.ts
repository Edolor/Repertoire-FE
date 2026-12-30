import { describe, expect, it } from "vitest";
import { cleanSources, describeNotice } from "./client";

const hrefs = (...urls: string[]) => cleanSources(urls.map((url) => ({ title: "T", url }))).map((s) => s.href);

describe("cleanSources", () => {
  it("keeps site and reading room pages", () => {
    expect(hrefs("https://www.aghoghomena.com/work/inlet?a=1#top", "https://room.aghoghomena.com/shelf")).toEqual([
      "/work/inlet?a=1#top",
      "https://room.aghoghomena.com/shelf",
    ]);
  });

  it("drops anything that could lead elsewhere", () => {
    expect(
      hrefs(
        "https://aghoghomena.com//evil.example/x",
        "https://aghoghomena.com/.//evil.example/x",
        "https://aghoghomena.com/\\\\evil.example/x",
        "https://aghoghomena.com.evil.example/x",
        "https://user:pw@aghoghomena.com/x",
        "http://aghoghomena.com/x",
        "javascript:alert(1)",
        "not a url",
      ),
    ).toEqual([]);
  });

  it("drops repeats and stops at four", () => {
    const pages = ["a", "a", "b", "c", "d", "e"].map((p) => `https://aghoghomena.com/${p}`);
    expect(hrefs(...pages)).toEqual(["/a", "/b", "/c", "/d"]);
  });
});

describe("describeNotice", () => {
  it("names one kind and stays general for several", () => {
    expect(describeNotice("redacted: phone")).toBe("Your phone number was removed before the assistant read it.");
    expect(describeNotice("redacted: email, phone")).toBe(
      "Some personal details were removed before the assistant read them.",
    );
    expect(describeNotice("something else")).toBeNull();
  });
});
