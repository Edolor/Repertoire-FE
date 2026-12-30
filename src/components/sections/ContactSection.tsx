import { Section } from "@/components/primitives/Section";
import { ContactForm } from "@/components/interactive/ContactForm";
import { CopyButton } from "@/components/primitives/CopyButton";
import { PERSON } from "@/content/site";

export function ContactSection() {
  return (
    <Section
      id="contact"
      eyebrow="Contact"
      title="Let's talk"
      intro="Open to full-time AI engineering roles: agents, LLM evaluation, applied ML. Hiring, or just want to talk shop? Use the form, or reach me directly below."
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <ContactForm />
        {/* Phones get these same links in the footer, a screen below. */}
        <div className="hidden font-mono text-[13px] sm:block lg:pt-6">
          <p className="t-label">Hiring / peer path, no form:</p>
          <ul className="mt-4 space-y-3">
            <li className="flex items-center gap-3">
              <a
                href={`mailto:${PERSON.email}`}
                className="hit link-underline text-link"
                data-umami-event="get-in-touch"
                data-umami-event-place="contact-email"
              >
                &gt; {PERSON.email}
              </a>
              <CopyButton value={PERSON.email} label="email" />
            </li>
            <li>
              <a
                href={PERSON.github}
                target="_blank"
                rel="noreferrer"
                className="hit link-underline text-text/75 transition-colors duration-150 hover:text-link"
              >
                &gt; GitHub
              </a>
            </li>
            <li>
              <a
                href={PERSON.linkedin}
                target="_blank"
                rel="noreferrer"
                className="hit link-underline text-text/75 transition-colors duration-150 hover:text-link"
              >
                &gt; LinkedIn
              </a>
            </li>
            <li>
              <a
                href={PERSON.resume}
                target="_blank"
                rel="noreferrer"
                data-umami-event="resume-download"
                data-umami-event-place="contact"
                className="hit link-underline text-text/75 transition-colors duration-150 hover:text-link"
              >
                &gt; Resume (PDF)
              </a>
            </li>
          </ul>
        </div>
      </div>
    </Section>
  );
}
