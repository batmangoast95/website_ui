import { test, expect, type Page, type APIRequestContext } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const localUrl = process.env.VITE_SUPABASE_URL!;
if (!["http://127.0.0.1:54321", "http://localhost:54321"].includes(localUrl)) {
  throw new Error("Refusing to run test setup against a non-local database.");
}
const admin = createClient(localUrl, process.env.NOIR_TEST_SERVICE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false }
});
const password = "NOIR-local-test-password-372!";
const adminEmail = "noir-admin@example.com";
const memberEmail = "noir-member@example.com";

async function login(page: Page, email: string) {
  await page.goto("/login");
  const age = page.getByRole("button", { name: "I am 18 or older" });
  if (await age.isVisible()) await age.click();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function emailLink(request: APIRequestContext, email: string, subject: string) {
  let link = "";
  await expect.poll(async () => {
    const inbox = await request.get("http://127.0.0.1:54324/api/v1/messages");
    if (!inbox.ok()) return "";
    const body = await inbox.json();
    const message = (body.messages || []).find((m: { Subject?: string; To?: { Address: string }[] }) =>
      m.Subject?.toLowerCase().includes(subject.toLowerCase()) && m.To?.some(recipient => recipient.Address.toLowerCase() === email.toLowerCase()));
    if (!message) return "";
    const detail = await request.get(`http://127.0.0.1:54324/api/v1/message/${message.ID}`);
    const content = await detail.json();
    const text = String(content.HTML || "") + " " + String(content.Text || "");
    link = (text.match(/https?:\/\/[^\s"'<>]*\/auth\/v1\/verify\?[^\s"'<>]+/) || [])[0]?.replace(/&amp;/g, "&") || "";
    return link;
  }, { timeout: 20000, intervals: [500, 1000, 2000] }).not.toBe("");
  return link;
}

test("local account, publishing, community and moderation flows", async ({ browser, request }) => {
  const { data: adminAccount, error: adminError } = await admin.auth.admin.createUser({
    email: adminEmail, password, email_confirm: true, user_metadata: { username: "noir_test_admin" }
  });
  expect(adminError).toBeNull();
  const { error: roleError } = await admin.from("user_roles").update({ role: "admin" }).eq("user_id", adminAccount.user!.id);
  expect(roleError).toBeNull();

  const memberContext = await browser.newContext();
  const member = await memberContext.newPage();
  await member.goto("/register");
  await member.getByRole("button", { name: "I am 18 or older" }).click();
  await member.getByLabel("Username").fill("test_member");
  await member.getByLabel("Email address").fill(memberEmail);
  await member.getByLabel("Password").fill(password);
  await member.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(member.getByRole("status")).toContainText("Check your email");
  const confirmation = await emailLink(request, memberEmail, "confirm");
  await member.goto(confirmation);
  await member.goto("/login");
  await login(member, memberEmail);
  await member.goto("/admin");
  await expect(member).toHaveURL(/\/dashboard$/);

  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await login(adminPage, adminEmail);
  await adminPage.goto("/admin");
  const boards = adminPage.locator("section").filter({ has: adminPage.getByRole("heading", { name: "Forum boards" }) });
  await boards.getByLabel("Board name").fill("Test board");
  await boards.getByLabel("URL slug").fill("test-board");
  await boards.getByLabel("Description").fill("A local test board.");
  await boards.getByRole("button", { name: "Create draft board" }).click();
  await expect(boards.getByText("Board created as a draft.")).toBeVisible();
  await boards.locator(".queue-row").filter({ hasText: "Test board" }).getByRole("button", { name: "Publish" }).click();
  await expect(boards.getByText("Board published.")).toBeVisible();
  const listingForm = adminPage.locator("main.admin-page > form.admin-form");
  await listingForm.getByLabel("Listing title").fill("Test discovery");
  await listingForm.getByLabel("Description").fill("A local-only discovery.");
  await listingForm.getByLabel("Official destination URL").fill("https://example.com/");
  await listingForm.getByRole("button", { name: "Refresh boards and creators" }).click();
  await listingForm.getByLabel("Community board (optional)").selectOption({ label: "Test board" });
  await listingForm.getByRole("button", { name: "Create draft", exact: true }).click();
  await expect(listingForm.getByText(/Draft created/)).toBeVisible();
  const queue = adminPage.locator("section").filter({ has: adminPage.getByRole("heading", { name: "Listing queue" }) });
  await queue.getByRole("checkbox").check();
  await queue.locator(".queue-row").filter({ hasText: "Test discovery" }).getByRole("button", { name: "Verify & publish" }).click();
  await expect(listingForm.getByText("Listing published.")).toBeVisible();
  await member.goto("/explore");
  await expect(member.getByRole("heading", { name: "Test discovery" })).toBeVisible();


  await member.goto("/community/test-board");
  await member.getByRole("button", { name: "Join to participate" }).click();
  await member.getByLabel("Topic title").fill("Test topic");
  await member.getByLabel("Message", { exact: true }).fill("A local-only discussion.");
  await member.getByRole("button", { name: "Post discussion" }).click();
  await member.getByRole("link", { name: /Test topic/ }).click();
  const topicUrl = member.url();
  await adminPage.goto("/community/test-board");
  await adminPage.getByRole("button", { name: "Join to participate" }).click();
  await adminPage.getByRole("link", { name: /Test topic/ }).click();
  await adminPage.getByLabel("Your reply").fill("A reply from the test administrator.");
  await adminPage.getByRole("button", { name: "Post reply" }).click();
  await expect(adminPage.getByText("A reply from the test administrator.")).toBeVisible();
  await member.goto("/notifications");
  await expect(member.getByText("New reply to your topic")).toBeVisible();
  await member.goto(topicUrl);
  await member.getByLabel("Your reply").fill("A local-only reply.");
  await member.getByRole("button", { name: "Post reply" }).click();
  await expect(member.getByText("A local-only reply.")).toBeVisible();
  await member.locator(".discussion-card").filter({ hasText: "A local-only reply." }).getByRole("button", { name: "Report", exact: true }).click();
  await member.getByRole("button", { name: "Submit report" }).click();
  await expect(member.getByText("Report received for review.")).toBeVisible();

  await adminPage.goto("/admin");
  const reports = adminPage.locator("section").filter({ has: adminPage.getByRole("heading", { name: "Recent reports" }) });
  await expect(reports.getByText("Safety or consent concern")).toBeVisible();
  await reports.getByRole("button", { name: "Hide content" }).first().click();
  await expect(adminPage.getByText("Content hidden and action recorded.")).toBeVisible();
  await member.reload();
  await expect(member.getByText("A local-only reply.")).toHaveCount(0);


  await member.goto("/dashboard");
  await member.getByRole("button", { name: "Sign out" }).click();
  await member.goto("/forgot-password");
  await member.getByLabel("Email address").fill(memberEmail);
  await member.getByRole("button", { name: "Send reset link" }).click();
  await expect(member.getByRole("status")).toContainText("check your email");
  const resetLink = await emailLink(request, memberEmail, "reset");
  await member.goto(resetLink);
  await expect(member).toHaveURL(/\/reset-password/);
  await member.getByLabel("New password").fill("NOIR-local-new-password-948!");
  await member.getByRole("button", { name: "Update password" }).click();
  await expect(member.getByRole("status")).toContainText("Password updated");
  await memberContext.close();
  await adminContext.close();
});
