/** @type {import('next').NextConfig} */

/*
 * CSP exceptions are OPT-IN and documented. The default policy is strict
 * same-origin. Each integration below adds the minimum hosts it needs, and
 * ONLY when its env var is set, mirroring the pdf.js-worker self-host
 * pattern. With no env configured, the policy is identical to the original
 * `default-src 'self'` and no third-party origin is allowed.
 *
 *  - Cookieless analytics (Plausible/Umami): NEXT_PUBLIC_ANALYTICS_SRC.
 *      Adds the script origin to script-src + its host to connect-src.
 *  - Owner console: NEXT_PUBLIC_CONSOLE_ORIGIN (https://command.aghoghomena.com)
 *      may frame pages, for the click heatmap. Nothing else may.
 *  - Cal.com booking embed: NEXT_PUBLIC_CALCOM_ORIGIN (e.g.
 *      https://cal.com or a self-hosted instance). Adds it to frame-src.
 *  - Cloudflare Turnstile: NEXT_PUBLIC_TURNSTILE_SITE_KEY present means the
 *      widget script loads; adds challenges.cloudflare.com to
 *      script-src/frame-src/connect-src.
 */
// javascript:, data: and file: URLs have the opaque origin "null", which
// must never reach a CSP source list.
const origin = (url) => {
  try {
    const o = new URL(url).origin;
    return o === "null" ? "" : o;
  } catch {
    return "";
  }
};

const ANALYTICS = origin(process.env.NEXT_PUBLIC_ANALYTICS_SRC);
const CALCOM = process.env.NEXT_PUBLIC_CALCOM_ORIGIN || "";
const CONSOLE = origin(process.env.NEXT_PUBLIC_CONSOLE_ORIGIN);
const TURNSTILE = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  ? "https://challenges.cloudflare.com"
  : "";

const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "drive.google.com", pathname: "/**" },
    ],
  },
  // Case studies taken down. Older resumes and shared links still point at
  // them, so they land on the work index instead of a 404.
  async redirects() {
    const retired = [
      "attack-surface-scanner",
      "company-website-php",
      "grant-campaign-orchestrator",
      "healthcare-claims-backend",
      "grantradar",
      "lender-partner-oracle",
      "school-management-platform",
      "voice-intake-agent",
      "canvas-grader",
      "mcp-security",
      "per-bag-suspicion-bagging",
      "face-recognition-poisoning",
      "llm-financial-auditing",
    ];
    return [
      ...retired.map((slug) => ({
        source: `/work/${slug}`,
        destination: "/work",
        permanent: false,
      })),
      // Folded into the coding-app case study.
      {
        source: "/work/semantic-memory",
        destination: "/work/agentic-coding-platform",
        permanent: false,
      },
    ];
  },
  async headers() {
    // Dev mode (React Refresh / HMR) evaluates modules via eval(), which
    // requires 'unsafe-eval'. Kept out of the production CSP.
    const isDev = process.env.NODE_ENV !== "production";

    const scriptSrc = [
      "script-src 'self' 'unsafe-inline'",
      isDev ? "'unsafe-eval'" : "",
      ANALYTICS,
      TURNSTILE,
    ]
      .filter(Boolean)
      .join(" ");

    // A local preview can point the assistant (NEXT_PUBLIC_ASSISTANT_API) or the
    // whole API (NEXT_PUBLIC_API_URL) at this machine; allowed in dev only, so
    // production stays as is.
    const localAssistant = isDev ? origin(process.env.NEXT_PUBLIC_ASSISTANT_API) : "";
    const localApi = isDev ? origin(process.env.NEXT_PUBLIC_API_URL) : "";

    const connectSrc = [
      "connect-src 'self' https://api.aghoghomena.com",
      localAssistant,
      localApi,
      ANALYTICS,
      TURNSTILE,
    ]
      .filter(Boolean)
      .join(" ");

    const frameSrc = ["frame-src 'self'", CALCOM, TURNSTILE]
      .filter(Boolean)
      .join(" ");

    const csp = (frameAncestors) =>
      [
        "default-src 'self'",
        scriptSrc,
        // pdf.js (react-pdf resume viewer) runs in a same-origin Web
        // Worker copied into /public; blob: covers its bootstrap path.
        "worker-src 'self' blob:",
        "style-src 'self' 'unsafe-inline'",
        "font-src 'self'",
        "img-src 'self' data: blob: https://drive.google.com",
        connectSrc,
        frameSrc,
        frameAncestors,
        "base-uri 'self'",
        "form-action 'self'",
      ].join("; ");

    return [
      {
        // /day-out is a private invitation shared by link. Header-level
        // noindex reaches crawlers that never parse the HTML (and covers
        // the generated opengraph-image under the same prefix).
        source: "/day-out/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      {
        source: "/day-out",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          // X-Frame-Options cannot name one allowed site, so with the console
          // set only the CSP frame-ancestors rule below applies.
          ...(CONSOLE ? [] : [{ key: "X-Frame-Options", value: "DENY" }]),
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: csp(
              CONSOLE ? `frame-ancestors ${CONSOLE}` : "frame-ancestors 'none'",
            ),
          },
        ],
      },
      {
        // Demo pages under /live/ are shown inside the case studies, so this
        // site (and only this site) may frame them. Later rules win, so these
        // replace the DENY above. The iframe is sandboxed, which gives the
        // page an opaque origin; its font requests are CORS requests and
        // need the allow-origin header to load.
        source: "/live/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Content-Security-Policy",
            value: csp("frame-ancestors 'self'"),
          },
          { key: "Access-Control-Allow-Origin", value: "*" },
          // The case study is the page to find; the bare demo is not.
          { key: "X-Robots-Tag", value: "noindex" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
