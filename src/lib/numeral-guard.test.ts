import { describe, it, expect, afterAll } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The repo reached through a folder with a space in its name. Symlinks are
// kept as given, so the script sees the spaced path in import.meta.url.
const dir = mkdtempSync(join(tmpdir(), "numeral guard "));
const repo = join(dir, "repo copy");
symlinkSync(join(__dirname, "..", ".."), repo, "dir");
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const guard = (...args: string[]) =>
  execFileSync(
    process.execPath,
    ["--preserve-symlinks", "--preserve-symlinks-main", join(repo, "scripts", "numeral-guard.mjs"), ...args],
    { encoding: "utf8" },
  );

describe("numeral-guard", () => {
  it("finds the content from a path with spaces in it", () => {
    const snap = join(dir, "snap.json");
    expect(guard("record", snap)).toMatch(/Recorded \d+ numeral tokens in [1-9]\d* files/);
    expect(guard("check", snap)).toContain("no numeral added or removed");
  });
});
