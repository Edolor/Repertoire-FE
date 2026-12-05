"use client";

import { useEffect } from "react";
import { koho, mono } from "@/fonts";
import { isStaleChunkError, hardReload, autoRecoverOnce } from "@/lib/recover";

// Catches errors in the root layout itself, so it renders its own <html> and
// <body> with none of the app's providers. Everything it needs is inline:
// tokens, type, the trace panel. The fonts are build-time class names and
// recover.ts is plain functions, so neither can fail at runtime. Plain <a>
// tags on purpose, since the router may be what broke.

const CSS = `
:root{--bg:238 239 233;--text:21 21 21;--surface:229 231 224;--divider:208 209 201;--accent:245 78 0;--link:184 58 0;--accent-strong:201 64 0}
.dark{--bg:21 21 21;--text:238 239 233;--surface:44 44 44;--divider:75 75 75;--link:245 78 0}
*{box-sizing:border-box;margin:0;border-color:rgb(var(--divider))}
html{font-synthesis:none}
body{min-height:100vh;display:flex;flex-direction:column;background:rgb(var(--bg));color:rgb(var(--text)/.9);font-family:var(--font-sans),system-ui,sans-serif;-webkit-font-smoothing:antialiased}
:focus-visible{outline:2px solid rgb(var(--link));outline-offset:2px;border-radius:2px}
.ge-m{font-family:var(--font-mono),ui-monospace,Menlo,monospace}
.ge-col{width:100%;max-width:72rem;margin:0 auto;padding:0 1.25rem}
.ge-bar{height:3.5rem;display:flex;align-items:center}
.ge-bar .ge-col{display:flex;align-items:center;justify-content:space-between}
.ge-mark{color:rgb(var(--text));font-weight:700;font-size:1rem;text-decoration:none}
.ge-mark i{display:inline-block;width:.5em;height:.95em;margin-left:.125rem;vertical-align:-.12em;background:rgb(var(--accent))}
.ge-lbl{font-size:.75rem;line-height:1rem;letter-spacing:.1em;text-transform:uppercase;color:rgb(var(--text)/.7)}
main{flex:1;padding:1.5rem 0 4rem}
.ge-grid{display:grid;gap:2.5rem}
.ge-eyebrow span{color:rgb(var(--link));margin-right:.5rem}
h1{margin-top:.75rem;max-width:15ch;font-size:clamp(2.25rem,.9rem + 2.6vw,3rem);font-weight:300;line-height:1.1;letter-spacing:-.025em;margin-left:-.09em;color:rgb(var(--text))}
.ge-lede{margin-top:1rem;max-width:36rem;font-size:15px;line-height:1.4;color:rgb(var(--text)/.7)}
.ge-acts{margin-top:1.5rem;display:grid;gap:.75rem}
.ge-btn{display:inline-flex;align-items:center;justify-content:center;height:2.75rem;padding:0 1.25rem;border:1px solid currentColor;border-radius:2px;background:transparent;color:rgb(var(--text));font:500 12px/1 var(--font-mono),ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;text-decoration:none;cursor:pointer;transition:background-color .15s,color .15s,border-color .15s}
.ge-btn:hover{background:rgb(var(--text));color:rgb(var(--bg))}
.ge-btn.ge-p{background:rgb(var(--accent-strong));border-color:rgb(var(--accent-strong));color:#fff}
.ge-btn.ge-p:hover{background:rgb(var(--text));border-color:rgb(var(--text));color:rgb(var(--bg))}
.ge-panel{border:1px solid rgb(var(--divider));background:rgb(var(--surface));display:flex;flex-direction:column;min-width:0}
.ge-pbar{display:flex;justify-content:space-between;gap:.75rem;padding:.5rem .75rem;border-bottom:1px solid rgb(var(--divider));font-size:11px;color:rgb(var(--text)/.7)}
.ge-trace{flex:1;list-style:none;padding:1rem .75rem;font-size:12px;line-height:1.8;background-image:linear-gradient(rgb(var(--divider)/.4) 1px,transparent 1px),linear-gradient(90deg,rgb(var(--divider)/.4) 1px,transparent 1px);background-size:22px 22px}
.ge-trace li{display:grid;grid-template-columns:7rem minmax(0,1fr);column-gap:.75rem}
.ge-trace li.ge-cmd{grid-template-columns:auto minmax(0,1fr);margin-bottom:.5rem}
.ge-trace .ge-k{color:rgb(var(--text)/.7)}
.ge-trace .ge-cmd .ge-k{color:rgb(var(--accent))}
.ge-trace .ge-v{overflow-wrap:anywhere}
.ge-trace .ge-fail{color:rgb(var(--link))}
.ge-trace .ge-dim{color:rgb(var(--text)/.7)}
.ge-foot{border-top:1px solid rgb(var(--divider));padding:1.25rem 0;font-size:12px;color:rgb(var(--text)/.7)}
.ge-foot .ge-col{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.75rem}
.ge-foot a{color:rgb(var(--link));text-decoration:none}
.ge-foot a:hover{text-decoration:underline}
@media (min-width:640px){.ge-col{padding:0 2rem}.ge-acts{display:flex;flex-wrap:wrap}main{padding-top:2.5rem}.ge-lede{font-size:1rem;line-height:1.625}.ge-trace{padding:1rem}}
@media (min-width:768px){.ge-bar{height:4rem}.ge-lbl{font-size:.6875rem}}
@media (min-width:1024px){.ge-grid{grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:4rem}.ge-panel{min-height:296px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const stale = isStaleChunkError(error);

  useEffect(() => {
    console.error(error);
  }, [error]);

  useEffect(() => {
    if (stale) autoRecoverOnce();
  }, [stale]);

  // The root layout's theme script never ran, so pick up the saved choice here.
  useEffect(() => {
    try {
      document.documentElement.classList.toggle(
        "dark",
        localStorage.getItem("theme-choice") === "dark",
      );
    } catch {
      // Storage blocked: stay on the light default.
    }
  }, []);

  const rows: [string, string, string?][] = stale
    ? [
        ["load chunk", "failed", "fail"],
        ["cause", "a newer build shipped", "dim"],
        ["action", "reload to latest"],
      ]
    : [
        ["boot", "failed", "fail"],
        ["boundary", "app/global-error", "dim"],
        ...(error.digest ? [["digest", error.digest] as [string, string]] : []),
        ["status", "500 app error", "fail"],
      ];

  return (
    <html lang="en" className={`${koho.variable} ${mono.variable}`}>
      <head>
        <title>Something broke | Aghoghomena Akasukpe</title>
        <meta name="robots" content="noindex" />
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
      </head>
      <body>
        <header className="ge-bar">
          <div className="ge-col">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="ge-mark ge-m" aria-label="Aghoghomena Akasukpe, home">
              aa<i aria-hidden />
            </a>
            <span className="ge-lbl ge-m">{stale ? "update" : "error"}</span>
          </div>
        </header>

        <main id="main">
          <div className="ge-col ge-grid">
            <div>
              <p className="ge-eyebrow ge-lbl ge-m">
                <span aria-hidden>&gt;</span>
                {stale ? "Update" : "500"}
              </p>
              <h1>{stale ? "A new version just shipped." : "Something broke on my side."}</h1>
              <p className="ge-lede">
                {stale
                  ? "Your browser was holding files from the previous build. Reloading to the latest copy."
                  : "The site failed to start. Nothing you did caused it. Try again, or go back to the home page for a fresh load."}
              </p>
              <div className="ge-acts">
                {stale ? (
                  <button type="button" className="ge-btn ge-p" onClick={hardReload}>
                    Reload latest
                  </button>
                ) : (
                  <button type="button" className="ge-btn ge-p" onClick={() => reset()}>
                    Try again
                  </button>
                )}
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a href="/" className="ge-btn">
                  Home
                </a>
              </div>
            </div>

            <div className="ge-panel ge-m">
              <div className="ge-pbar">
                <span>trace.500</span>
                <span aria-hidden>{stale ? "resolved: reload" : "boot: failed"}</span>
              </div>
              <ol className="ge-trace" aria-label="Error trace">
                <li className="ge-cmd">
                  <span className="ge-k" aria-hidden>
                    $
                  </span>
                  <span className="ge-v">boot app</span>
                </li>
                {rows.map(([k, v, tone]) => (
                  <li key={k}>
                    <span className="ge-k">{k}</span>
                    <span className={`ge-v ${tone ? `ge-${tone}` : ""}`}>{v}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </main>

        <footer className="ge-foot ge-m">
          <div className="ge-col">
            <span>© {new Date().getFullYear()} Aghoghomena Akasukpe</span>
            <a href="mailto:me@aghoghomena.com">me@aghoghomena.com</a>
          </div>
        </footer>
      </body>
    </html>
  );
}
