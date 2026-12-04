#!/usr/bin/env node
// Records every numeral token in each content .mdx file and compares a later
// state against that record, so an edit pass can prove it changed no number.
//
//   node scripts/numeral-guard.mjs record [snapshot.json]
//   node scripts/numeral-guard.mjs check  [snapshot.json]
//
// A token is a run of digits with any inner "." or "," groups: 18,012 and
// 0.0477 and 1.2.22 each count once. "check" compares the tokens of each file
// as a multiset. Tokens that only changed position are listed as moved and do
// not fail; any token added or removed fails with exit code 1. Chart
// directive lines ({chart=bar col=3 ...}) are markup, not prose: their column
// numbers are skipped.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

// fileURLToPath, not URL.pathname: that keeps spaces as %20 and Windows
// drives as /C:/.
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CONTENT = join(ROOT, "src/content");
const DEFAULT_SNAPSHOT = join(ROOT, ".numeral-snapshot.json");
const TOKEN = /\d+(?:[.,]\d+)*/g;

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return files(p);
    return p.endsWith(".mdx") ? [p] : [];
  });
}

const DIRECTIVE_LINE = /^\{\s*chart\s*=.*\}\s*$/gm;

export function tokens(text) {
  return text.replace(DIRECTIVE_LINE, "").match(TOKEN) ?? [];
}

function count(list) {
  const m = new Map();
  for (const t of list) m.set(t, (m.get(t) ?? 0) + 1);
  return m;
}

export function compare(before, after) {
  const a = count(before);
  const b = count(after);
  const added = [];
  const removed = [];
  for (const [t, n] of b) if (n > (a.get(t) ?? 0)) added.push(`${t} x${n - (a.get(t) ?? 0)}`);
  for (const [t, n] of a) if (n > (b.get(t) ?? 0)) removed.push(`${t} x${n - (b.get(t) ?? 0)}`);
  const moved = !added.length && !removed.length && before.join("|") !== after.join("|");
  return { added, removed, moved };
}

function snapshot() {
  const out = {};
  for (const f of files(CONTENT).sort()) out[relative(ROOT, f)] = tokens(readFileSync(f, "utf8"));
  return out;
}

const [cmd = "check", path = DEFAULT_SNAPSHOT] = process.argv.slice(2);

if (cmd === "record") {
  const snap = snapshot();
  writeFileSync(path, JSON.stringify(snap, null, 1) + "\n");
  const total = Object.values(snap).reduce((s, l) => s + l.length, 0);
  console.log(`Recorded ${total} numeral tokens in ${Object.keys(snap).length} files to ${relative(ROOT, path) || path}`);
} else if (cmd === "check") {
  if (!existsSync(path)) {
    console.error(`No snapshot at ${path}. Run "record" first.`);
    process.exit(2);
  }
  const before = JSON.parse(readFileSync(path, "utf8"));
  const now = snapshot();
  let failed = false;
  for (const file of new Set([...Object.keys(before), ...Object.keys(now)])) {
    if (!(file in now)) {
      console.log(`REMOVED FILE ${file}`);
      failed = true;
      continue;
    }
    if (!(file in before)) {
      console.log(`NEW FILE ${file} (${now[file].length} tokens, not compared)`);
      continue;
    }
    const { added, removed, moved } = compare(before[file], now[file]);
    if (added.length || removed.length) {
      failed = true;
      console.log(`CHANGED ${file}`);
      if (added.length) console.log(`  added:   ${added.join(", ")}`);
      if (removed.length) console.log(`  removed: ${removed.join(", ")}`);
    } else if (moved) {
      console.log(`moved   ${file} (same numerals, new order)`);
    }
  }
  console.log(failed ? "Numeral guard: FAILED" : "Numeral guard: no numeral added or removed");
  process.exit(failed ? 1 : 0);
} else {
  console.error('Usage: numeral-guard.mjs record|check [snapshot.json]');
  process.exit(2);
}
