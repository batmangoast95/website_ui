import { test, expect } from "@playwright/test";

test("public directory reads published listings from Supabase", async ({ page }) => {
  const response = page.waitForResponse(r => r.url().includes("/rest/v1/listings?") && r.request().method() === "GET");
  await page.goto("/explore");
  expect((await response).status()).toBe(200);
  await expect(page.getByRole("heading", { name: /Discover something/i })).toBeVisible();
  await expect(page.locator(".notice-inline")).toHaveCount(0);
});

test("public communities load from Supabase", async ({ page }) => {
  const response = page.waitForResponse(r => r.url().includes("/rest/v1/communities?") && r.request().method() === "GET");
  await page.goto("/communities");
  expect((await response).status()).toBe(200);
  await expect(page.getByRole("heading", { name: /Communities/ })).toBeVisible();
});

test("invalid credentials do not sign in", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "I am 18 or older" }).click();
  await page.getByLabel("Email address").fill("noir-browser-test@example.invalid");
  await page.getByLabel("Password").fill("not-a-real-password-123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
