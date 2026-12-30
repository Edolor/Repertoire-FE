import Link from "next/link";
import { PERSON } from "@/content/site";
import { CopyButton } from "@/components/primitives/CopyButton";
import { SoundToggle } from "@/components/primitives/SoundToggle";
import { ButtonLink } from "@/components/ui/Button";
import { contactTag } from "@/lib/track";
import { AskAi } from "./AskAi";
import { FooterName } from "./FooterName";

const SITE_LINKS = [
  { href: "/work", label: "Work" },
  { href: "/writing", label: "Writing" },
  { href: "/about", label: "About" },
  { href: "/research", label: "Research" },
  { href: "/#contact", label: "Contact" },
];

// Underline draws in under the text; on phones the link box is 44px tall and
// at least 44px wide (short ones like RSS too) without moving the text.
const linkCls =
  "u-host inline-flex items-center opacity-75 transition-opacity duration-150 hover:opacity-100 focus-visible:opacity-100 max-sm:-mx-2 max-sm:min-h-[2.75rem] max-sm:min-w-[2.75rem] max-sm:px-2 sm:-my-1.5 sm:py-1.5";
const label = "t-label text-bg/70 dark:text-text/70";

// Ink band in light theme; in dark theme a shade below the page so it still
// reads as a band. Children colour from currentColor so both work. Columns
// use the same 7/5 tracks as the hero and contact sections. On phones the
// home launcher floats in the corner, so the footer ends with room for it
// (launcher, its 20px offset, the safe area) and the last line scrolls clear.
export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-text text-bg max-sm:pb-[calc(4rem+env(safe-area-inset-bottom))] dark:border-t dark:border-divider dark:bg-black/40 dark:text-text">
      <div className="mx-auto grid max-w-content gap-10 px-gutter pb-8 pt-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start lg:gap-16 lg:pt-16">
        <div>
          <p className="t-h2 max-w-[22ch]">
            Building agents people can trust in production.
          </p>
          <div className="mt-6 hidden flex-wrap gap-3 sm:flex">
            <ButtonLink
              href="/#contact"
              variant="primary"
              className="[--focus:var(--bg)] dark:[--focus:var(--text)]"
              data-umami-event="get-in-touch"
              data-umami-event-place="footer"
            >
              Get in touch
            </ButtonLink>
            <ButtonLink
              href={PERSON.resume}
              target="_blank"
              variant="inverse"
              data-umami-event="resume-download"
              data-umami-event-place="footer"
            >
              Resume
            </ButtonLink>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-10 gap-y-8 font-mono text-[13px]">
          <nav aria-label="Footer">
            <p className={label}>Site</p>
            <ul className="mt-4 flex flex-col gap-2.5 max-sm:gap-0">
              {SITE_LINKS.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className={linkCls} {...contactTag(n.href, "footer-nav")}>
                    <span className="link-underline">{n.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className={label}>Elsewhere</p>
            <ul className="mt-4 flex flex-col gap-2.5 max-sm:gap-0">
              <li>
                <a href={PERSON.github} target="_blank" rel="noreferrer" className={linkCls}>
                  <span className="link-underline">GitHub</span>
                </a>
              </li>
              <li>
                <a href={PERSON.linkedin} target="_blank" rel="noreferrer" className={linkCls}>
                  <span className="link-underline">LinkedIn</span>
                </a>
              </li>
              <li>
                <a
                  href={PERSON.resume}
                  target="_blank"
                  rel="noreferrer"
                  className={linkCls}
                  data-umami-event="resume-download"
                  data-umami-event-place="footer-links"
                >
                  <span className="link-underline">Resume</span>
                </a>
              </li>
              <li>
                <Link href="/feed.xml" className={linkCls}>
                  <span className="link-underline">RSS</span>
                </Link>
              </li>
            </ul>
          </div>
          <div className="col-span-2 flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${PERSON.email}`}
              className={linkCls}
              data-umami-event="get-in-touch"
              data-umami-event-place="footer-email"
            >
              <span className="link-underline">{PERSON.email}</span>
            </a>
            <CopyButton
              value={PERSON.email}
              label="email"
              className="inline-flex h-11 min-w-[2.75rem] items-center justify-center rounded-[2px] border border-current px-2 font-mono text-[12px] font-medium uppercase tracking-[0.08em] opacity-75 transition-opacity duration-150 hover:opacity-100 sm:h-8 sm:min-w-0"
            />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-content px-gutter">
        <div className="border-t border-bg/15 py-6 dark:border-text/15">
          <AskAi />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-bg/15 py-5 font-mono text-xs dark:border-text/15">
          <p className="opacity-75">
            © {new Date().getFullYear()} {PERSON.name}.
            {/* The shortcut only exists where the header shows its chip. */}
            <span className="hidden lg:inline">
              {" "}
              This site is software you can poke: press{" "}
              <span className="border border-current px-1">&#8984;K</span>.
            </span>
          </p>
          <SoundToggle className="hit link-underline hidden opacity-75 transition-opacity duration-150 hover:opacity-100 sm:inline" />
        </div>
      </div>

      <FooterName name={PERSON.name} />
    </footer>
  );
}
