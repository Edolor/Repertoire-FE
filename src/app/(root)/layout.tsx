import ResumeProvider from "@/context/ResumeContext/ResumeContext";
import { ScrollProgress } from "@/components/primitives/ScrollProgress";
import { SmoothScroll } from "@/components/primitives/SmoothScroll";
import { SectionRail } from "@/components/primitives/SectionRail";
import { ScrollToTop } from "@/components/primitives/ScrollToTop";
import { ChunkRecover } from "@/components/primitives/ChunkRecover";
import { PageTransition } from "@/components/primitives/PageTransition";
import { Toaster } from "@/components/primitives/Toaster";
import { KonamiEgg } from "@/components/primitives/KonamiEgg";
import { SelfDrivingTour } from "@/components/primitives/SelfDrivingTour";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CommandPalette } from "@/components/command/CommandPalette";
import OsModeProvider from "@/components/os/OsModeContext";
import { OsGate } from "@/components/os/OsGate";
import { SkipLink } from "@/components/primitives/SkipLink";
import { AgentShellDock } from "@/components/interactive/AgentShellDock";
import { RoomOrb } from "@/components/interactive/RoomOrb";

export default function RootGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ResumeProvider>
      <OsModeProvider>
        <OsGate>
          <SkipLink />
          <ChunkRecover />
          <CommandPalette />
          <SmoothScroll />
          <ScrollProgress />
          <SectionRail />
          <Toaster />
          <KonamiEgg />
          <SelfDrivingTour />
          <Header />
          <main id="main" tabIndex={-1} className="pt-14 focus:outline-none md:pt-16">
            <PageTransition>{children}</PageTransition>
          </main>
          <Footer />
          <ScrollToTop />
          <AgentShellDock />
          <RoomOrb />
        </OsGate>
      </OsModeProvider>
    </ResumeProvider>
  );
}
