import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ResumeProvider, { useResume } from "./ResumeContext";

vi.mock("next/dynamic", () => ({ default: () => () => null }));

function Opener() {
  const { open } = useResume();
  return (
    <button type="button" onClick={open}>
      Resume
    </button>
  );
}

describe("ResumeProvider", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("counts each opening of the viewer as resume-open", () => {
    const umamiTrack = vi.fn();
    vi.stubGlobal("umami", { track: umamiTrack });
    render(
      <ResumeProvider>
        <Opener />
      </ResumeProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    expect(umamiTrack).toHaveBeenCalledTimes(2);
    expect(umamiTrack).toHaveBeenCalledWith("resume-open");
  });

  it("still opens without Umami", () => {
    render(
      <ResumeProvider>
        <Opener />
      </ResumeProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    expect(screen.getByRole("button", { name: "Resume" })).toBeInTheDocument();
  });
});
