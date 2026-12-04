import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ThemeProvider, { useTheme } from "./ThemeContext";

function Toggle() {
  const { toggle } = useTheme();
  return <button onClick={toggle}>switch</button>;
}

const bar = () => document.querySelector('meta[name="theme-color"]')!.getAttribute("content");

beforeEach(() => {
  document.head.innerHTML = '<meta name="theme-color" content="#EEEFE9">';
  document.documentElement.className = "";
  localStorage.clear();
  window.matchMedia = ((q: string) => ({ matches: false, media: q })) as unknown as typeof window.matchMedia;
});

describe("ThemeProvider", () => {
  it("keeps the light bar and saves nothing when no theme was chosen", () => {
    render(<ThemeProvider><Toggle /></ThemeProvider>);
    expect(bar()).toBe("#EEEFE9");
    expect(localStorage.getItem("theme-choice")).toBeNull();
  });

  it("paints the browser bar dark for a saved dark choice, and light again on toggle", () => {
    document.documentElement.classList.add("dark"); // set by the pre-paint script
    render(<ThemeProvider><Toggle /></ThemeProvider>);
    expect(bar()).toBe("#151515");
    fireEvent.click(screen.getByText("switch"));
    expect(bar()).toBe("#EEEFE9");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("theme-choice")).toBe("light");
  });
});
