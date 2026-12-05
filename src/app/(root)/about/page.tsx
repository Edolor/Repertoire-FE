import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import portrait from "@/assets/img/mena.jpg";
import { ABOUT_NARRATIVE, PERSON } from "@/content/site";
import { fetchAbout } from "@/lib/queries";
import type { AboutProps } from "@/types/About.types";
import { PageHeader } from "@/components/primitives/PageHeader";
import { AboutDetails } from "@/components/sections/AboutDetails";
import { Testimonials } from "@/components/sections/Testimonials";
import { JsonLd } from "@/components/JsonLd";
import {
  graph,
  personNode,
  profilePageNode,
  breadcrumbNode,
} from "@/lib/seo";

const ABOUT_DESCRIPTION =
  "Aghoghomena Akasukpe, Senior AI Engineer. Background, experience, education, and honours: agent infrastructure and forward-deployed LLM work at Farpoint, Software Engineer at Cavista, Best Graduating Student (First Class), MSc Computer Science at Ontario Tech, PST 2025, $35K Mitacs BSI award.";

export const metadata: Metadata = {
  title: "About",
  description: ABOUT_DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: {
    type: "profile",
    url: "/about",
    title: `About | ${PERSON.name}`,
    description: ABOUT_DESCRIPTION,
  },
};

const aboutLd = graph(
  personNode,
  profilePageNode("/about"),
  breadcrumbNode([
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
  ]),
);

// Re-fetch the (slow-moving) about data at most hourly. Fetching on the server
// puts the experience/education/honours in the SSR HTML for crawlers and AEO,
// instead of behind a client spinner.
export const revalidate = 3600;

export default async function AboutPage() {
  // Fail-soft: if the API is unreachable at build/revalidate, fall back to the
  // client fetch inside AboutDetails (its existing loading/error UI).
  let initialAbout: AboutProps | undefined;
  try {
    initialAbout = await fetchAbout();
  } catch {
    initialAbout = undefined;
  }

  return (
    <div className="mx-auto w-full max-w-content px-gutter pb-12 pt-6 sm:pb-16 sm:pt-10">
      <JsonLd data={aboutLd} />
      {/* Phones: heading, portrait, story. Large screens: heading and story
          on the 7 column track; the portrait fills the 5 column track and
          stays in view beside the story. */}
      <div className="grid gap-y-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-x-16">
        <PageHeader
          eyebrow="About"
          title={PERSON.name}
          intro={<p className="font-mono text-[13px] text-link">{PERSON.role}</p>}
        />
        <Image
          src={portrait}
          alt="Aghoghomena Akasukpe"
          width={360}
          height={450}
          priority
          placeholder="blur"
          sizes="(min-width: 1024px) 360px, 160px"
          className="aspect-[4/5] w-32 rounded-[2px] border border-divider object-cover object-top sm:w-40 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:w-full lg:max-w-[360px] lg:self-start lg:justify-self-start"
        />
        <div className="lg:col-start-1 lg:row-start-2">
          <div className="max-w-[36rem] space-y-4 leading-[1.55] text-text/90">
            {ABOUT_NARRATIVE.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[13px]">
            <Link href="/work" className="hit link-underline text-link">
              Selected work &gt;
            </Link>
            <Link href="/research" className="hit link-underline text-link">
              Research &amp; publications &gt;
            </Link>
            <Link href="/writing" className="hit link-underline text-link">
              Writing &gt;
            </Link>
          </div>
        </div>
      </div>

      <Testimonials className="mt-10" />

      <AboutDetails initialData={initialAbout} />
    </div>
  );
}
