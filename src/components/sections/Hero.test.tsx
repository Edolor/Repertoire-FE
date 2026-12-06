import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/components/interactive/AgentGraph", () => ({ AgentGraph: () => null }));

import { Hero } from "./Hero";

describe("Hero calls to action", () => {
  it("tags Get in touch as get-in-touch from the hero", () => {
    render(<Hero />);
    const cta = screen.getByRole("link", { name: "Get in touch" });
    expect(cta).toHaveAttribute("data-umami-event", "get-in-touch");
    expect(cta).toHaveAttribute("data-umami-event-place", "hero");
  });

  it("tags the resume link as resume-download", () => {
    render(<Hero />);
    const resume = screen.getByRole("link", { name: "Resume" });
    expect(resume).toHaveAttribute("href", expect.stringMatching(/\.pdf$/));
    expect(resume).toHaveAttribute("data-umami-event", "resume-download");
  });
});
