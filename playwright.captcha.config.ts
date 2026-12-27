import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/captcha",
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:4176", ...devices["Desktop Chrome"] },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 4176 --strictPort",
    url: "http://127.0.0.1:4176",
    timeout: 30000,
    reuseExistingServer: false,
    env: {
      VITE_SUPABASE_URL: "http://127.0.0.1:54321",
      VITE_SUPABASE_PUBLISHABLE_KEY: "local-captcha-test-key",
      VITE_TURNSTILE_SITE_KEY: "local-captcha-test-site-key"
    }
  }
});
