"use client";
import { createContext, useContext, useState, useEffect, useCallback } from "react";

// Page background per theme (--bg in globals.css).
const BAR_COLOR = { light: "#EEEFE9", dark: "#151515" } as const;

type ThemeContextProps = {
  theme: string;
  setTheme: React.Dispatch<React.SetStateAction<string>>;
  toggle: () => void;
};
const ThemeContext = createContext<ThemeContextProps>({} as ThemeContextProps);

export const useTheme = () => useContext(ThemeContext);

export default function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  // Initialized from the class the anti-FOUC script put on <html>.
  const [theme, setTheme] = useState<string>("");

  useEffect(() => {
    setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);

  useEffect(() => {
    if (theme !== "dark" && theme !== "light") return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    // The mobile browser bar follows the chosen theme, not just the default
    // light value layout.tsx renders.
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", BAR_COLOR[theme]);
  }, [theme]);

  const toggle = useCallback(() => {
    // Enable a brief whole-page color crossfade for this switch only.
    const el = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      el.classList.add("theme-anim");
      window.setTimeout(() => el.classList.remove("theme-anim"), 460);
    }
    setTheme((t) => {
      const next = t === "dark" ? "light" : "dark";
      // Saved only on an explicit switch, so light stays the default.
      try {
        localStorage.setItem("theme-choice", next);
      } catch {}
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}
