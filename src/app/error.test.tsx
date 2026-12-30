import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => "/about",
  useRouter: () => ({ push: () => {}, prefetch: () => {} }),
}));
vi.mock("@/components/interactive/RoomOrb", () => ({ RoomOrb: () => null }));
vi.mock("@/components/interactive/AssistantDock", () => ({
  AssistantDock: ({ canSummarise = true }) => <i data-testid="chat" data-summarise={String(canSummarise)} />,
}));
// Lenis measures the page with ResizeObserver, which jsdom lacks.
vi.mock("@/components/primitives/SmoothScroll", () => ({ SmoothScroll: () => null }));

import ErrorPage from "./error";

const boom = () =>
  Object.assign(new Error("db password is hunter2"), { digest: "3141592653" });

// The trace types in as hidden copy; the readable summary is what a person
// or screen reader gets, so read the whole document text.
const text = () => document.body.textContent ?? "";

describe("error boundary page", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("shows the digest and never the message in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<ErrorPage error={boom()} reset={() => {}} />);
    expect(text()).toContain("3141592653");
    expect(text()).not.toContain("hunter2");
  });

  it("adds the message to the trace in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<ErrorPage error={boom()} reset={() => {}} />);
    expect(text()).toContain("hunter2");
  });

  it("renders in the site chrome with one h1, logs the error, and retries", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const reset = vi.fn();
    const err = boom();
    render(<ErrorPage error={err} reset={reset} />);
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(log).toHaveBeenCalledWith(err);
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(reset).toHaveBeenCalledOnce();
  });
});
