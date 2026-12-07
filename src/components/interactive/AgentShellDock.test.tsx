import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

let pathname = "/";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => pathname,
}));
vi.mock("@/context/ThemeContext/ThemeContext", () => ({
  useTheme: () => ({ theme: "light", toggle: () => {} }),
}));
vi.mock("@/components/os/OsModeContext", () => ({
  useOsMode: () => ({ active: false }),
}));

import { AgentShellDock, DOCK_KEY } from "./AgentShellDock";

const flush = () => act(() => new Promise((r) => requestAnimationFrame(() => r(null))));

beforeEach(() => {
  pathname = "/";
  sessionStorage.clear();
  // Skip the boot typing so the input is enabled straight away.
  sessionStorage.setItem("term-booted", "1");
});
afterEach(() => {
  document.documentElement.removeAttribute("data-shell-open");
  document.documentElement.removeAttribute("data-shell-dock");
});

describe("AgentShellDock", () => {
  it("opens from the launcher, runs a command, and closes on Escape back to the launcher", async () => {
    render(<AgentShellDock />);
    const launcher = screen.getByRole("button", { name: "Open agent shell" });
    expect(launcher).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(launcher);
    await flush();
    const input = screen.getByLabelText("Terminal command input");
    expect(input).toHaveFocus();
    expect(sessionStorage.getItem(DOCK_KEY)).toBe("1");
    expect(document.documentElement).toHaveAttribute("data-shell-open");

    fireEvent.change(input, { target: { value: "whoami" } });
    fireEvent.submit(input.closest("form")!);
    expect(
      screen.getAllByText(
        "Aghoghomena Akasukpe, senior AI engineer. I build AI agents that hold up in production.",
      ).length,
    ).toBeGreaterThan(1);

    fireEvent.keyDown(input, { key: "Escape" });
    expect(launcher).toHaveFocus();
    expect(launcher).toHaveAttribute("aria-expanded", "false");
    expect(sessionStorage.getItem(DOCK_KEY)).toBe("0");
    expect(document.getElementById("agent-shell-panel")).toHaveAttribute("inert");
  });

  it("restores an open panel from the session without taking focus", async () => {
    sessionStorage.setItem(DOCK_KEY, "1");
    render(<AgentShellDock />);
    await flush();
    expect(screen.getByRole("button", { name: "Hide agent shell" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByLabelText("Terminal command input")).not.toHaveFocus();
  });

  it("tags only the opening click on the launcher as chat-open", async () => {
    // Umami listens for clicks in the capture phase and reads the attribute
    // from the nearest tagged element, so this does the same.
    const seen: (string | null)[] = [];
    const onClick = (e: MouseEvent) =>
      seen.push(
        (e.target as Element).closest("[data-umami-event]")?.getAttribute("data-umami-event") ?? null,
      );
    document.addEventListener("click", onClick, true);
    try {
      render(<AgentShellDock />);
      const launcher = screen.getByRole("button", { name: "Open agent shell" });
      expect(launcher).toHaveAttribute("data-umami-event", "chat-open");

      fireEvent.click(launcher);
      await flush();
      expect(launcher).not.toHaveAttribute("data-umami-event");

      fireEvent.click(launcher);
      await flush();
      expect(seen).toEqual(["chat-open", null]);
    } finally {
      document.removeEventListener("click", onClick, true);
    }
  });

  it("stays off article pages", () => {
    pathname = "/writing/a-post";
    render(<AgentShellDock />);
    expect(screen.queryByRole("button", { name: /agent shell/ })).toBeNull();
    expect(document.documentElement).not.toHaveAttribute("data-shell-dock");
  });
});
