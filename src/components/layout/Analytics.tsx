import Script from "next/script";

/**
 * Cookieless, self-hostable analytics (Umami or Plausible). NOT GA4.
 * Renders nothing unless NEXT_PUBLIC_ANALYTICS_SRC and one site id are set,
 * so by default there is no third-party script and no CSP exception is
 * needed. When configured, the script host must also be added to
 * script-src/connect-src in next.config.js (it reads the same env vars and
 * documents the exception).
 *
 * Umami: NEXT_PUBLIC_UMAMI_WEBSITE_ID (its tracker honours Do Not Track).
 * Plausible: NEXT_PUBLIC_ANALYTICS_DOMAIN.
 */
export function Analytics() {
  const src = process.env.NEXT_PUBLIC_ANALYTICS_SRC;
  const umami = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
  const domain = process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN;
  if (!src) return null;
  if (umami) {
    return (
      <Script
        src={src}
        data-website-id={umami}
        data-do-not-track="true"
        strategy="afterInteractive"
        defer
      />
    );
  }
  if (!domain) return null;
  return (
    <Script
      src={src}
      data-domain={domain}
      strategy="afterInteractive"
      defer
    />
  );
}
