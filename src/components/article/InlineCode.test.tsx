import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { InlineCode, plainCaption } from "./InlineCode";

describe("InlineCode", () => {
  it("renders backtick spans as code and keeps the rest as text", () => {
    const { container } = render(<p><InlineCode text="Run `npm i` first." /></p>);
    expect(container.querySelector("code.inline-code")!.textContent).toBe("npm i");
    expect(container.textContent).toBe("Run npm i first.");
  });

  it("strips backticks for labels", () => {
    expect(plainCaption("Run `npm i` first.")).toBe("Run npm i first.");
    expect(plainCaption("No code here")).toBe("No code here");
  });
});
