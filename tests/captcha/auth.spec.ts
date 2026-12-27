import { test, expect } from "@playwright/test";

for (const flow of [
  { path: "/login", button: "Sign in", endpoint: "/token" },
  { path: "/register", button: "Create account", endpoint: "/signup" },
  { path: "/forgot-password", button: "Send reset link", endpoint: "/recover" }
]) {
  test(`security token is required and sent for ${flow.path}`, async ({ page }) => {
    const requests: Array<Record<string, any>> = [];
    await page.route("https://challenges.cloudflare.com/turnstile/v0/api.js**", async route => {
      await route.fulfill({ contentType: "application/javascript", body: `
        var widgets = {};
        var nextWidgetId = 0;
        window.turnstile = {
          render: function(el, options) {
            var id = "test-widget-" + (++nextWidgetId);
            var button = document.createElement("button");
            button.type = "button"; button.textContent = "Verify test challenge";
            button.onclick = function() { options.callback("local-test-token"); };
            el.appendChild(button); widgets[id] = button; return id;
          },
          remove: function(id) { if (widgets[id]) { widgets[id].remove(); delete widgets[id]; } }
        };
      ` });
    });
    await page.route("http://127.0.0.1:54321/auth/v1/**", async route => {
      if (new URL(route.request().url()).pathname.endsWith(flow.endpoint)) {
        requests.push(route.request().postDataJSON());
      }
      await route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ msg: "Expected test rejection" }) });
    });
    await page.goto(flow.path);
    const age = page.getByRole("button", { name: "I am 18 or older" });
    if (await age.isVisible()) await age.click();
    if (flow.path === "/register") await page.getByLabel("Username").fill("local_member");
    await page.getByLabel("Email address").fill("member@example.com");
    if (flow.path !== "/forgot-password") await page.getByLabel("Password").fill("password-for-local-test");
    await page.getByRole("button", { name: flow.button, exact: true }).click();
    await expect(page.getByRole("alert")).toContainText("Please complete the security verification.");
    expect(requests).toHaveLength(0);
    await page.getByRole("button", { name: "Verify test challenge" }).click();
    await page.getByRole("button", { name: flow.button, exact: true }).click();
    await expect.poll(() => requests.length).toBe(1);
    expect(requests[0].gotrue_meta_security.captcha_token).toBe("local-test-token");
    await expect(page.getByRole("button", { name: "Verify test challenge" })).toBeVisible();
    await page.getByRole("button", { name: flow.button, exact: true }).click();
    await expect(page.getByRole("alert")).toContainText("Please complete the security verification.");
    expect(requests).toHaveLength(1);
  });
}
