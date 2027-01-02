"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { isAxiosError } from "axios";
import { zodResolver } from "@hookform/resolvers/zod";
import Script from "next/script";
import { contactSchema, type ContactInput } from "@/lib/contact-schema";
import { useCreateMessage } from "@/hooks/useQueries";
import { Input, Textarea, Label } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { PERSON } from "@/content/site";
import { track } from "@/lib/track";

const CALCOM = process.env.NEXT_PUBLIC_CALCOM_LINK; // e.g. https://cal.com/you/intro
const TURNSTILE = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export function ContactForm() {
  const mutation = useCreateMessage();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactInput>({ resolver: zodResolver(contactSchema) });

  // True when the API's reason went under a field; the general alert then
  // stays hidden. Any other failure, a 400 of another shape included, shows it.
  const [shownOnField, setShownOnField] = useState(false);

  const onSubmit = (data: ContactInput) => {
    if (data.company_website) return; // honeypot tripped, drop silently
    setShownOnField(false);
    mutation.mutate(
      { name: data.name, email: data.email, message: data.message },
      {
        // Counted only once the server has accepted it, and with no fields:
        // nothing the visitor typed goes to analytics.
        onSuccess: () => track("contact-sent"),
        onError: (err) => {
          // The API answers a bad field with {field: ["reason"]}. Show it
          // under that field instead of a generic failure.
          if (!isAxiosError(err) || err.response?.status !== 400) return;
          const body = err.response.data as Partial<Record<"name" | "email" | "message", string[]>>;
          for (const field of ["name", "email", "message"] as const) {
            const reason = body?.[field]?.[0];
            if (reason) {
              setError(field, { message: reason });
              setShownOnField(true);
            }
          }
        },
      },
    );
  };

  const status = isAxiosError(mutation.error) ? mutation.error.response?.status : undefined;

  if (mutation.isSuccess) {
    return (
      <div className="border border-divider bg-surface p-6 font-mono text-sm">
        <p className="flex items-center gap-2 text-link">
          <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden>
            <circle
              cx="12"
              cy="12"
              r="10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              opacity="0.4"
            />
            <path
              d="M7 12.5l3.2 3.2L17 8.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="check-draw"
            />
          </svg>
          message sent.
        </p>
        <p className="mt-2 text-text/75">
          I got this instantly and will get back to you by email.
        </p>
        {CALCOM ? (
          <div className="mt-5">
            <p className="mb-2 text-text/70">
              Want to skip the back-and-forth? Grab a slot:
            </p>
            <iframe
              title="Book a call"
              src={CALCOM}
              className="h-[520px] w-full border border-divider"
            />
          </div>
        ) : (
          <a
            href={`mailto:${PERSON.email}`}
            className="mt-4 inline-block text-link hover:underline"
            data-umami-event="get-in-touch"
            data-umami-event-place="form-sent-email"
          >
            or email me directly &gt;
          </a>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-md border border-divider bg-surface p-4 sm:p-6"
    >
      {TURNSTILE && (
        <>
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js"
            strategy="afterInteractive"
          />
          <div
            className="cf-turnstile mb-4"
            data-sitekey={TURNSTILE}
          />
        </>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="name">Name</Label>
          <Input id="name" {...register("name")} aria-invalid={!!errors.name} />
          {errors.name && (
            <p className="mt-1 font-mono text-xs text-link">
              {errors.name.message}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            {...register("email")}
            aria-invalid={!!errors.email}
          />
          {errors.email && (
            <p className="mt-1 font-mono text-xs text-link">
              {errors.email.message}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4">
        <Label htmlFor="message">One line about the problem</Label>
        <Textarea
          id="message"
          rows={3}
          {...register("message")}
          aria-invalid={!!errors.message}
          placeholder="e.g. building an agent platform and need someone who can own the orchestration + tooling layer"
        />
        {errors.message && (
          <p className="mt-1 font-mono text-xs text-link">
            {errors.message.message}
          </p>
        )}
      </div>

      {/* Honeypot: visually hidden, off the tab order. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="company_website">Company website</label>
        <input
          id="company_website"
          tabIndex={-1}
          autoComplete="off"
          {...register("company_website")}
        />
      </div>

      {mutation.isError && !shownOnField && (
        <p
          role="alert"
          className="mt-4 border border-accent/40 bg-accent/5 px-3 py-2 font-mono text-xs text-link"
        >
          {status === 429
            ? "That's the limit for today from this connection."
            : "The message didn't go through."}{" "}
          Email me directly:{" "}
          <a
            className="underline"
            href={`mailto:${PERSON.email}`}
            data-umami-event="get-in-touch"
            data-umami-event-place="form-error-email"
          >
            {PERSON.email}
          </a>
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={isSubmitting || mutation.isPending}>
          {mutation.isPending ? "sending…" : "Send"}
        </Button>
        <a
          href={`mailto:${PERSON.email}`}
          className="hit link-underline font-mono text-[13px] text-link"
          data-umami-event="get-in-touch"
          data-umami-event-place="form-email"
        >
          or just email me &gt;
        </a>
      </div>
    </form>
  );
}
