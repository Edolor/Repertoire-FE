import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { Footer } from "./Footer";
import { PERSON } from "@/content/site";

describe("Footer contact tags", () => {
  it("tells its Get in touch apart from the hero's", () => {
    render(<Footer />);
    const cta = screen.getByRole("link", { name: "Get in touch" });
    expect(cta).toHaveAttribute("data-umami-event", "get-in-touch");
    expect(cta).toHaveAttribute("data-umami-event-place", "footer");
  });

  it("tags the Contact nav link and the email, and no other site link", () => {
    render(<Footer />);
    const nav = screen.getByRole("navigation", { name: "Footer" });
    expect(within(nav).getByRole("link", { name: "Contact" })).toHaveAttribute(
      "data-umami-event-place",
      "footer-nav",
    );
    expect(within(nav).getByRole("link", { name: "Work" })).not.toHaveAttribute("data-umami-event");
    expect(screen.getByRole("link", { name: PERSON.email })).toHaveAttribute(
      "data-umami-event",
      "get-in-touch",
    );
  });

  it("tags every resume link as resume-download", () => {
    render(<Footer />);
    const resumes = screen.getAllByRole("link", { name: "Resume" });
    expect(resumes).toHaveLength(2);
    for (const r of resumes) expect(r).toHaveAttribute("data-umami-event", "resume-download");
  });
});
