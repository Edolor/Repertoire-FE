import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { AUTHOR, Byline } from "./Byline";

const terms = (dl: Element) =>
  [...dl.querySelectorAll(".byline-field")].map((f) => [f.querySelector("dt")!.textContent, f.querySelector("dd")!.textContent]);

describe("Byline", () => {
  it("names the author, linked to the about page, with the role", () => {
    render(<Byline fields={[]} />);
    expect(screen.getByRole("link", { name: AUTHOR.name })).toHaveAttribute("href", "/about");
    // The site's own title, as in the JSON-LD and the OG images.
    expect(screen.getByText("Agentic AI Engineer")).toHaveClass("byline-role");
  });

  it("lists a post's published, updated and read fields in order as labels over values", () => {
    const { container } = render(
      <Byline
        fields={[
          { label: "Published", value: "December 3, 2026" },
          { label: "Updated", value: "December 4, 2026" },
          { label: "Read", value: "15 min" },
        ]}
      />,
    );
    const dl = container.querySelector("dl.byline-fields")!;
    expect(terms(dl)).toEqual([
      ["Published", "December 3, 2026"],
      ["Updated", "December 4, 2026"],
      ["Read", "15 min"],
    ]);
    // The label sits above its value.
    for (const f of dl.querySelectorAll(".byline-field")) expect(f.firstElementChild!.tagName).toBe("DT");
    expect(container.querySelector(".byline-more")).toBeNull();
  });

  it("puts wide fields on their own line under the row", () => {
    const { container } = render(
      <Byline
        fields={[
          { label: "Year", value: "2026" },
          { label: "Role", value: "Sole engineer" },
          { label: "Stack", value: "TypeScript, Electron", wide: true },
        ]}
      />,
    );
    const row = container.querySelector(".byline-row")!;
    expect(terms(row.querySelector("dl")!)).toEqual([
      ["Year", "2026"],
      ["Role", "Sole engineer"],
    ]);
    const more = container.querySelector("dl.byline-more")!;
    expect(row.contains(more)).toBe(false);
    expect(terms(more)).toEqual([["Stack", "TypeScript, Electron"]]);
  });

  it("ends the row with a contact link", () => {
    const { container } = render(<Byline fields={[{ label: "Read", value: "4 min" }]} />);
    const row = container.querySelector(".byline-row")! as HTMLElement;
    const contact = within(row).getByRole("link", { name: "Contact" });
    expect(contact).toHaveAttribute("href", "/#contact");
    expect(row.lastElementChild).toBe(contact);
  });

  it("shows no photo or avatar", () => {
    const { container } = render(<Byline fields={[]} />);
    expect(container.querySelector("img, svg")).toBeNull();
  });
});
