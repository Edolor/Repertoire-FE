import type { Config } from "tailwindcss";

const withAlpha = (token: string) => `rgb(var(${token}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: [
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/content/**/*.{md,mdx}",
    // The article markup is built by these plugins at compile time, so the
    // class names they emit (code-head, callout-label, c-bar...) live here.
    "./src/lib/rehype/**/*.ts",
  ],
  // Syntax-highlighting token classes (hljs-*) are emitted by rehype-highlight
  // into the build-time HTML, which the content globs above never scan, so keep
  // their theme rules from being purged, and auto-cover new token types.
  safelist: [{ pattern: /^hljs/ }],
  theme: {
    fontFamily: {
      sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      mono: ["var(--font-mono)", "ui-monospace", "monospace"],
    },
    extend: {
      colors: {
        bg: withAlpha("--bg"),
        text: withAlpha("--text"),
        surface: withAlpha("--surface"),
        divider: withAlpha("--divider"),
        accent: withAlpha("--accent"),
        "accent-2": withAlpha("--accent-2"),
        link: withAlpha("--link"),
        "accent-3": withAlpha("--accent-3"),
        "accent-fg": withAlpha("--accent-fg"),
        "accent-strong": withAlpha("--accent-strong"),
      },
      maxWidth: {
        content: "72rem",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
