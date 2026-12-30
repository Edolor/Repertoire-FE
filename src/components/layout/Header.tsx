"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useResume } from "@/context/ResumeContext/ResumeContext";
import { useTheme } from "@/context/ThemeContext/ThemeContext";
import { useOsMode } from "@/components/os/OsModeContext";
import { NAV, PERSON } from "@/content/site";
import { Cursor } from "@/components/primitives/Cursor";
import { RollText } from "@/components/primitives/RollText";
import { cn } from "@/lib/cn";
import { contactTag } from "@/lib/track";

// The phone menu also lists Research, which the desktop bar leaves to the
// footer. It goes before Contact.
const MENU = [
  ...NAV.filter((n) => n.href !== "/#contact"),
  { href: "/research", label: "Research" },
  ...NAV.filter((n) => n.href === "/#contact"),
];

export function openCommandPalette() {
  window.dispatchEvent(new CustomEvent("open-command-palette"));
}

// Sun↔moon that morphs: a mask circle slides in to carve the crescent while the
// rays fade and rotate out. Geometry/opacity transitions are CSS so the global
// reduced-motion rule collapses them automatically.
function ThemeIcon({ dark }: { dark: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden focusable="false">
      <mask id="theme-moon">
        <rect x="0" y="0" width="24" height="24" fill="white" />
        <circle
          cx={dark ? 17 : 30}
          cy="7"
          r="8"
          fill="black"
          style={{ transition: "cx 0.45s ease" }}
        />
      </mask>
      <circle
        cx="12"
        cy="12"
        r={dark ? 7 : 5.5}
        fill="currentColor"
        mask="url(#theme-moon)"
        style={{ transition: "r 0.45s ease" }}
      />
      <g
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        style={{
          transition: "opacity 0.4s ease, transform 0.45s ease",
          transformOrigin: "center",
          opacity: dark ? 0 : 1,
          transform: dark ? "rotate(40deg) scale(0.5)" : "rotate(0) scale(1)",
        }}
      >
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i * Math.PI) / 4;
          const x = 12 + Math.cos(a) * 9;
          const y = 12 + Math.sin(a) * 9;
          const x2 = 12 + Math.cos(a) * 11;
          const y2 = 12 + Math.sin(a) * 11;
          return <line key={i} x1={x} y1={y} x2={x2} y2={y2} />;
        })}
      </g>
    </svg>
  );
}

export function Header() {
  const { open } = useResume();
  const { theme, toggle } = useTheme();
  const { enable, desktop, mounted } = useOsMode();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [tucked, setTucked] = useState(false);
  const pathname = usePathname();
  // Active when on the destination page (covers nested routes like
  // /work/[slug] -> Work). Hash links (Contact) never light up.
  const isNavActive = (href: string) =>
    href.startsWith("/") &&
    !href.includes("#") &&
    href !== "/" &&
    (pathname === href || pathname.startsWith(`${href}/`));

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  // Tuck the bar away while reading down, bring it back on any scroll up.
  // A small dead zone keeps trackpad jitter from flicking it.
  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      setScrolled(y > 8);
      if (y < 96) {
        setTucked(false);
        last = y;
        return;
      }
      if (Math.abs(y - last) < 6) return;
      setTucked(y > last);
      last = y;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const hidden = tucked && !menuOpen;

  // Bordered header controls share one height, one type style and one hover:
  // the border darkens and the label goes to full ink. Phones get 44px.
  const ctl =
    "inline-flex h-9 items-center justify-center rounded-[2px] border border-divider px-3 font-mono text-[12px] font-medium uppercase leading-none tracking-[0.08em] text-text/80 transition-colors duration-150 ease-[cubic-bezier(.4,0,.2,1)] hover:border-text/40 hover:text-text max-md:min-h-[2.75rem] max-md:min-w-[2.75rem] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:min-w-[2.75rem]";

  return (
    <>
    <header
      data-tucked={hidden || undefined}
      className={cn(
        "fixed inset-x-0 top-0 z-40 isolate h-14 transition-transform duration-300 ease-[cubic-bezier(.4,0,.2,1)] focus-within:translate-y-0 motion-reduce:transition-none md:h-16",
        hidden ? "-translate-y-full" : "translate-y-0",
      )}
    >
      <div
        aria-hidden
        className={cn(
          "header-veil pointer-events-none absolute inset-x-0 top-0 -z-10 bg-bg transition-opacity duration-300 motion-reduce:transition-none max-md:bottom-0 md:-bottom-5 md:bg-bg/85 md:backdrop-blur-md",
          scrolled || menuOpen ? "opacity-100" : "opacity-0",
        )}
      />
      <div className="mx-auto flex h-full max-w-content items-center justify-between gap-4 px-gutter md:grid md:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          className="-m-3 flex items-center gap-2 justify-self-start p-3 font-mono text-base font-bold"
          aria-label="Aghoghomena Akasukpe, home"
        >
          <span>
            aa<Cursor className="ml-0.5 h-[0.95em] w-[0.5em]" />
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-6 justify-self-center font-mono text-[13px] md:flex"
        >
          {NAV.map((n) => {
            const isActive = isNavActive(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isActive ? "true" : undefined}
                {...contactTag(n.href, "header")}
                className={cn(
                  "roll-host u-host -my-1.5 py-2.5 transition-colors duration-150 hover:text-text [@media(pointer:coarse)]:-my-3 [@media(pointer:coarse)]:py-3.5",
                  isActive ? "text-link" : "text-text/75",
                )}
              >
                <span className="link-underline">
                  <RollText>{n.label}</RollText>
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 justify-self-end">
          {mounted && desktop && (
            <button
              type="button"
              onClick={enable}
              aria-label="Switch to desktop mode"
              className={cn(ctl, "hidden lg:inline-flex")}
            >
              Desktop mode
            </button>
          )}
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label="Open command palette"
            className={cn(ctl, "hidden normal-case tracking-normal lg:[@media(hover:hover)]:inline-flex")}
          >
            <span aria-hidden>&#8984;K</span>
          </button>
          <a
            href={PERSON.github}
            target="_blank"
            rel="noreferrer"
            className="u-host hidden h-9 items-center px-2 font-mono text-[13px] text-text/75 transition-colors duration-150 hover:text-text sm:inline-flex [@media(pointer:coarse)]:h-11"
          >
            <span className="link-underline">GitHub</span>
          </a>
          <button type="button" onClick={open} className={ctl}>
            Resume
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            className={cn(ctl, "w-9 px-0 [@media(pointer:coarse)]:w-11")}
          >
            <ThemeIcon dark={theme === "dark"} />
          </button>
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className={cn(ctl, "w-9 px-0 text-sm md:hidden [@media(pointer:coarse)]:w-11")}
          >
            {menuOpen ? "✕" : "≡"}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-b border-divider bg-bg md:hidden">
          <nav aria-label="Mobile" className="flex flex-col px-gutter pb-4 font-mono">
            {MENU.map((n) => {
              const isActive = isNavActive(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={isActive ? "true" : undefined}
                  {...contactTag(n.href, "mobile-menu")}
                  className={cn(
                    "flex min-h-[2.75rem] items-center border-b border-divider py-2",
                    isActive ? "text-link" : "text-text/80",
                  )}
                >
                  <span aria-hidden className="mr-2 text-link">
                    &gt;
                  </span>
                  {n.label}
                </Link>
              );
            })}
            <a
              href={PERSON.github}
              target="_blank"
              rel="noreferrer"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[2.75rem] items-center py-2 text-text/80"
            >
              <span aria-hidden className="mr-2 text-link">&gt;</span>
              GitHub
            </a>
          </nav>
        </div>
      )}
    </header>

      {/* Dimming backdrop behind the open mobile menu (tap to close). Sits
          below the header's stacking context so the bar + menu stay crisp. */}
      {menuOpen && (
        <div
          aria-hidden
          onClick={() => setMenuOpen(false)}
          className="fixed inset-x-0 bottom-0 top-14 z-30 bg-black/50 backdrop-blur-sm md:hidden"
        />
      )}
    </>
  );
}
