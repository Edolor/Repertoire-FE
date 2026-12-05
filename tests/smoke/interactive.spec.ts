import { test, expect } from "@playwright/test";
import { trackPageErrors, assertNoErrors } from "./helpers";

// The docked assistant is client-only. A build never evaluates it; only a
// real browser does. Opening it must not need the backend.
test("assistant panel opens from the launcher with suggestions", async ({
  page,
}, testInfo) => {
  const errors = trackPageErrors(page);
  await page.goto("/");

  await page
    .getByRole("button", { name: "Ask about my work" })
    .click({ timeout: 30_000 });
  const panel = page.getByRole("region", { name: "Ask about Mena's work" });
  await expect(panel).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("Your question")).toBeFocused();
  await expect(
    panel.getByRole("button", { name: "What has Mena built with AI agents?" }),
  ).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();

  assertNoErrors(errors, testInfo);
});

// Command palette (cmdk) is mounted globally and opened by ⌘/Ctrl-K.
test("command palette opens with the keyboard and navigates", async ({
  page,
}, testInfo) => {
  const errors = trackPageErrors(page);
  await page.goto("/");

  // Warm the route before the keyboard interaction (dev cold-compile).
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
    timeout: 30_000,
  });
  await page.keyboard.press("ControlOrMeta+k");
  const search = page.getByPlaceholder("Jump to anything…");
  await expect(search).toBeVisible();

  await search.fill("writing");
  await page.getByRole("option", { name: /Writing/i }).first().click();
  await expect(page).toHaveURL(/\/writing$/);

  assertNoErrors(errors, testInfo);
});

// The home About is a slim teaser; the full experience/education/honours now
// live on the dedicated /about page. Assert the teaser links there (no popup,
// no backend dependency).
test("home About teaser links to the full /about page", async ({
  page,
}, testInfo) => {
  const errors = trackPageErrors(page);
  await page.goto("/");

  const link = page.getByRole("link", {
    name: /Full background & experience/i,
  });
  await expect(link).toBeVisible({ timeout: 30_000 });
  await link.click();

  await expect(page).toHaveURL(/\/about$/, { timeout: 30_000 });
  await expect(
    page.getByRole("heading", { level: 1, name: /Aghoghomena Akasukpe/i }),
  ).toBeVisible({ timeout: 30_000 });

  assertNoErrors(errors, testInfo);
});
