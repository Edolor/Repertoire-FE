import { AboutProps, BaseExperienceProps } from "@/types/About.types";

// CV order: ongoing roles first, then by end date, newest first; ties by start.
// ISO dates (YYYY-MM-DD) compare correctly as strings.
export const byRecency = (a: BaseExperienceProps, b: BaseExperienceProps): number => {
  const end = (x: BaseExperienceProps) => x.end_date || "9999-12-31";
  return end(b).localeCompare(end(a)) || b.start_date.localeCompare(a.start_date);
};

// Some image URLs come back as `http://` (mixed content under our HTTPS +
// strict CSP). Rewrite every incoming media URL to https.
export const https = (url?: string): string =>
  typeof url === "string" ? url.replace(/^http:\/\//i, "https://") : "";

export function sanitizeAbout(a: AboutProps): AboutProps {
  const fixBanner = <T extends { banner: string }>(x: T): T => ({
    ...x,
    banner: https(x.banner),
  });
  return {
    experiences: [...(a.experiences ?? [])].sort(byRecency),
    education: [...(a.education ?? [])].sort(byRecency),
    awards: (a.awards ?? []).map(fixBanner),
    certifications: (a.certifications ?? []).map(fixBanner),
  };
}
