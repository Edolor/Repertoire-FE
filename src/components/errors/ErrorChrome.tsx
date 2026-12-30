"use client";

import { useEffect } from "react";
import ResumeProvider from "@/context/ResumeContext/ResumeContext";
import OsModeProvider from "@/components/os/OsModeContext";
import { OsGate } from "@/components/os/OsGate";
import { SkipLink } from "@/components/primitives/SkipLink";
import { ChunkRecover } from "@/components/primitives/ChunkRecover";
import { SmoothScroll } from "@/components/primitives/SmoothScroll";
import { ScrollProgress } from "@/components/primitives/ScrollProgress";
import { PageTransition } from "@/components/primitives/PageTransition";
import { Toaster } from "@/components/primitives/Toaster";
import { ScrollToTop } from "@/components/primitives/ScrollToTop";
import { CommandPalette } from "@/components/command/CommandPalette";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AssistantDock } from "@/components/interactive/AssistantDock";
import { RoomOrb } from "@/components/interactive/RoomOrb";

/**
 * The root not-found and error boundaries render outside the (root) group
 * layout, so they would otherwise come up with no header or footer. This
 * puts the same chrome around them. Home-only pieces (section rail, the
 * tour, the floating CTA) stay out. Keep it in step with (root)/layout.tsx.
 */
export function ErrorChrome({ children }: { children: React.ReactNode }) {
  return (
    <ResumeProvider>
      <RestoreHtmlClasses />
      <OsModeProvider>
        <OsGate>
          <SkipLink />
          <ChunkRecover />
          <CommandPalette />
          <SmoothScroll />
          <ScrollProgress />
          <Toaster />
          <Header />
          <main id="main" tabIndex={-1} className="pt-14 focus:outline-none md:pt-16">
            <PageTransition>{children}</PageTransition>
          </main>
          <Footer />
          <ScrollToTop />
          <AssistantDock canSummarise={false} />
          <RoomOrb />
        </OsGate>
      </OsModeProvider>
    </ResumeProvider>
  );
}

// When a server render throws, React rebuilds the page on the client and
// <html> comes back with only its server classes, so the `js` and `dark`
// classes the head script set are gone and a dark-theme visitor gets the
// light page. Put them back. This runs before ThemeProvider's mount effect
// (children first), which then reads the theme from the class as usual.
function RestoreHtmlClasses() {
  useEffect(() => {
    const el = document.documentElement;
    el.classList.add("js");
    try {
      if (localStorage.getItem("theme-choice") === "dark") el.classList.add("dark");
    } catch {
      // Storage blocked: light is the default anyway.
    }
  }, []);
  return null;
}
