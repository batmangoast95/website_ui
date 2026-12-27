import { test, expect } from "@playwright/test";

test("homepage shows forum and isolated preview state", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("Local visual preview");
  await expect(page.getByRole("heading", { name: "Forum boards" })).toBeVisible();
  await expect(page.getByText("No boards published yet.")).toBeVisible();
  await page.getByRole("button", { name: "I am 18 or older" }).click();
  await page.getByRole("link", { name: /All communities/i }).click();
  await expect(page).toHaveURL(/\/communities$/);
  await expect(page.getByRole("heading", { name: /Communities/ })).toBeVisible();
});

test("signed-out member and admin pages redirect to login", async ({ page }) => {
  for (const route of ["/admin", "/dashboard", "/profile", "/notifications", "/activity"]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Welcome back." })).toBeVisible();
  }
});

test("mobile navigation opens and reaches creators", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "I am 18 or older" }).click();
  await page.getByRole("button", { name: "Toggle menu" }).click();
  await page.locator("nav.main-nav").getByRole("link", { name: "Creators" }).click();
  await expect(page).toHaveURL(/\/creators$/);
  await expect(page.getByRole("heading", { name: /Meet the/ })).toBeVisible();
});
